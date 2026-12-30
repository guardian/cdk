{
  pkgs ? import <nixpkgs> { },
}:
pkgs.mkShell {
  buildInputs = [
    pkgs.nodejs_24
    pkgs.typescript-language-server
    pkgs.pnpm
  ];
}
