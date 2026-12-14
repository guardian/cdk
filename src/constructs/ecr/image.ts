import { ContainerImage } from "aws-cdk-lib/aws-ecs";
import type { Construct } from "constructs";
import type { ContainerDefinition, ContainerImageConfig } from "aws-cdk-lib/aws-ecs";
import type * as ecr from "aws-cdk-lib/aws-ecr";

// Clone of aws-cdk-lib EcrImage except a digest is always used instead of a tag
// https://github.com/aws/aws-cdk/blob/main/packages/aws-cdk-lib/aws-ecs/lib/images/ecr.ts
export class GuImage extends ContainerImage {
  /**
   * The image name. Images in Amazon ECR repositories can be specified by either using the full registry/repository:tag or
   * registry/repository@digest.
   *
   * For example, 012345678910.dkr.ecr.<region-name>.amazonaws.com/<repository-name>:latest or
   * 012345678910.dkr.ecr.<region-name>.amazonaws.com/<repository-name>@sha256:94afd1f2e64d908bc90dbca0035a5b567EXAMPLE.
   */
  public readonly imageName: string;

  /**
   * Constructs a new instance of the GuImage class.
   */
  constructor(
    private readonly repository: ecr.IRepository,
    private readonly digest: string,
  ) {
    super();

    this.imageName = this.repository.repositoryUriForDigest(this.digest);
  }

  public bind(_scope: Construct, containerDefinition: ContainerDefinition): ContainerImageConfig {
    this.repository.grantPull(containerDefinition.taskDefinition.obtainExecutionRole());

    return {
      imageName: this.imageName,
    };
  }
}
