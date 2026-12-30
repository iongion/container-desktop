import type { ConnectionRuntimeInfo } from "@/container-client/resourceSyncProtocol";
import type { ContainerEngine } from "@/container-client/types/engine";
import type { Registry } from "@/container-client/types/registry";

export interface RegistryConnectionGroup {
  connection: Pick<ConnectionRuntimeInfo, "id" | "name" | "engine">;
  registries: Registry[];
}

export interface SearchableRegistry {
  registry: Registry;
  connectionId: string;
  connectionName: string;
}

// A registry endpoint is only searchable through an engine that advertises support for it. The global
// registries.json describes each endpoint with the engines that can use it (for example, quay.io is
// Podman-only here because Docker's CLI search endpoint is restricted to Docker Hub).
export function registrySupportsConnection(
  registry: Registry,
  connection: RegistryConnectionGroup["connection"],
): boolean {
  if (!registry.enabled) {
    return false;
  }
  if (!registry.engine.length) {
    return true;
  }
  return registry.engine.includes(connection.engine as ContainerEngine);
}

// Keep the connection that owns each searchable registry. The previous drawer flattened every group into
// a registry-name map and then searched without a host, so the request could fall back to an unrelated
// engine (or no engine at all) in the always-merged multi-connection workspace.
export function buildSearchableRegistries(groups: RegistryConnectionGroup[]): SearchableRegistry[] {
  const byName = new Map<string, SearchableRegistry>();

  for (const group of groups) {
    for (const registry of group.registries) {
      if (!registrySupportsConnection(registry, group.connection)) {
        continue;
      }
      if (!byName.has(registry.name)) {
        byName.set(registry.name, {
          registry,
          connectionId: group.connection.id,
          connectionName: group.connection.name,
        });
      }
    }
  }

  return [...byName.values()];
}
