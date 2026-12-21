# Adding volumes to a `GuLoadBalancedAppExperimental` ECS task

The application container in the ECS task has a read-only root filesystem (to comply with FSBP ECS.5), so anything the
app needs to write to must be on a volume.

`GuLoadBalancedAppExperimental` exposes the task definition's volumes as `pattern.volumes`, typed as
`CfnTaskDefinition.VolumeProperty[]`. It is only set when `ecsProps` is provided, and starts with the log router's
`logging-volume` (plus the S3 Files volume if `s3Config` is set). Anything you push to it before synthesis is added to
the task definition.

Adding a volume is only half the job: you must also mount it in the container, and (for EBS) configure it on the service.

> Use `taskDefinition.findContainer(app)` to get the application container. The app container is the one named after
> your `app` prop.

## Option 1: an EBS volume per task (preferred)

ECS can create a new EBS volume for each task when it starts, and delete it when the task stops. This gives each task a
fixed-size, isolated disk, so one task cannot use up another's space or the instance's root volume. EBS volumes are
supported for tasks on ECS Managed Instances. See the
[ECS documentation](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/ebs-volumes.html).

```ts
import { Size } from "aws-cdk-lib";
import { EbsDeviceVolumeType } from "aws-cdk-lib/aws-ec2";
import { FileSystemType, ServiceManagedVolume } from "aws-cdk-lib/aws-ecs";

const pattern = new GuLoadBalancedAppExperimental(stack, {
  app: "my-app",
  // ...
});

const volume = new ServiceManagedVolume(stack, "EbsVolume", {
  name: "ebs",
  managedEBSVolume: {
    size: Size.gibibytes(10),
    volumeType: EbsDeviceVolumeType.GP3,
    fileSystemType: FileSystemType.XFS,
    encrypted: true,
    // `role` is omitted, so CDK creates one with the AmazonECSInfrastructureRolePolicyForVolumes managed policy
  },
});

const container = pattern.ecsService?.taskDefinition.findContainer("my-app");
if (container) {
  // Mounts the volume in the container
  volume.mountIn(container, { containerPath: "/var/ebs", readOnly: false });
}

// Adds the EBS configuration to the service (`VolumeConfigurations`)...
pattern.ecsService?.addVolume(volume);

// ...and declares the volume on the task definition as configured at launch.
// This is needed because the pattern writes `pattern.volumes` over the task definition's volumes.
pattern.volumes?.push({ name: volume.name, configuredAtLaunch: true });
```

Things to know:

- **At most one EBS volume can be attached to each task.** CDK throws a validation error if more than one is added to the
  service. If the app needs several writeable directories, put them under the one mount point.
- The root filesystem is read-only, so you cannot create symlinks to the volume at runtime. Create any symlinks when the
  image is built, in the Dockerfile (they dangle until the volume is mounted), e.g.
  `ln -s /var/ebs/nginx-cache /var/cache/nginx`.
- The volume starts empty, so the entrypoint must create the directories, e.g. `mkdir -p /var/ebs/nginx-cache`. Where
  the software allows it, it is simpler to point its configuration straight at the volume (e.g. nginx's
  `client_body_temp_path`, `proxy_temp_path`, `proxy_cache_path`) than to use symlinks.
- If the container runs as a non-root user, set `USER` in the Dockerfile. ECS then configures group-based permissions on
  the volume so that user can read and write it; no `chown` is needed. A container running as root has full access.
- Creating and attaching a volume adds time to task start-up, and each instance has a limit on attached EBS volumes.
  Test the effect on scale-out time before relying on it.
- You pay for the whole provisioned size of each task's volume.
- The pattern's `volumes` array replaces the task definition's volumes, so volumes added with
  `taskDefinition.addVolume(...)` are not included. Push them to `pattern.volumes` instead.

## Option 2: a named volume on the managed instance's disk

A volume with only a `name` is an ephemeral, task-scoped volume. On ECS Managed Instances it is backed by the instance's
EBS root volume.

```ts
const pattern = new GuLoadBalancedAppExperimental(stack, {
  app: "my-app",
  // ...
});

pattern.volumes?.push({ name: "scratch" });

pattern.ecsService?.taskDefinition.findContainer("my-app")?.addMountPoints({
  containerPath: "/var/scratch",
  sourceVolume: "scratch",
  readOnly: false,
});
```

Things to know:

- **This storage is shared.** It uses free space on the instance's root volume, which is also used by the OS, container
  images, and every other task on that instance. **If one task fills the disk, other tasks on the same instance can fail
  too.**
- **There is no size limit per volume or per task.** The limit is the free space on the instance's root volume.
- The data is removed when the task stops.
- Size the root volume with `storageSizeGiB` on the capacity provider's storage configuration, and alarm on disk usage.
- If using this for nginx, set limits such as `client_max_body_size` and `proxy_max_temp_file_size`, and always set
  `max_size` on any `proxy_cache_path`; without it the cache grows until the disk is full.
