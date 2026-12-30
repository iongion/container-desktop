import { describe, expect, it } from "vitest";

import { ContainerEngine } from "@/container-client/types/engine";
import type { Registry } from "@/container-client/types/registry";
import { buildSearchableRegistries, type RegistryConnectionGroup } from "./SearchImagesDrawer.logic";

const registry = (name: string, engines: ContainerEngine[], enabled = true): Registry => ({
  id: name,
  name,
  created: "2026-01-01T00:00:00.000Z",
  weight: 0,
  enabled,
  isRemovable: true,
  isSystem: false,
  engine: engines,
});

const group = (id: string, name: string, engine: ContainerEngine, registries: Registry[]): RegistryConnectionGroup => ({
  connection: { id, name, engine },
  registries,
});

describe("buildSearchableRegistries", () => {
  it("keeps the connection that can search each registry", () => {
    const dockerIo = registry("docker.io", [ContainerEngine.PODMAN, ContainerEngine.DOCKER]);
    const quayIo = registry("quay.io", [ContainerEngine.PODMAN]);
    const ghrcIo = registry("ghrc.io", [ContainerEngine.PODMAN]);

    const result = buildSearchableRegistries([
      group("system-default.docker", "System Docker", ContainerEngine.DOCKER, [dockerIo, quayIo]),
      group("system-default.podman", "System Podman", ContainerEngine.PODMAN, [dockerIo, quayIo, ghrcIo]),
    ]);

    expect(result).toEqual([
      { registry: dockerIo, connectionId: "system-default.docker", connectionName: "System Docker" },
      { registry: quayIo, connectionId: "system-default.podman", connectionName: "System Podman" },
      { registry: ghrcIo, connectionId: "system-default.podman", connectionName: "System Podman" },
    ]);
  });

  it("does not expose disabled registries", () => {
    const disabled = registry("disabled.example", [ContainerEngine.DOCKER], false);
    const result = buildSearchableRegistries([group("docker", "Docker", ContainerEngine.DOCKER, [disabled])]);
    expect(result).toEqual([]);
  });

  it("treats an empty engine list as compatible with every connection", () => {
    const shared = registry("shared.example", []);
    const result = buildSearchableRegistries([group("docker", "Docker", ContainerEngine.DOCKER, [shared])]);
    expect(result).toEqual([{ registry: shared, connectionId: "docker", connectionName: "Docker" }]);
  });
});
