import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  resolveConnectionHost: vi.fn(),
  searchRegistry: vi.fn(),
  adapterHosts: [] as unknown[],
}));

vi.mock("@/web-app/domain/engineHost", () => ({
  resolveConnectionHost: mocks.resolveConnectionHost,
}));

vi.mock("@/container-client/adapters/registries", () => ({
  RegistriesAdapter: class {
    constructor(host: unknown) {
      mocks.adapterHosts.push(host);
    }

    searchRegistry(options: unknown) {
      return mocks.searchRegistry(options);
    }
  },
}));

import type { Registry } from "@/container-client/types/registry";
import { searchRegistryForConnection } from "./queries";

const registry: Registry = {
  id: "quay.io",
  name: "quay.io",
  created: "2026-01-01T00:00:00.000Z",
  weight: 0,
  enabled: true,
  isRemovable: true,
  isSystem: false,
  engine: [],
};

describe("searchRegistryForConnection", () => {
  beforeEach(() => {
    mocks.resolveConnectionHost.mockReset();
    mocks.searchRegistry.mockReset();
    mocks.adapterHosts.length = 0;
    mocks.searchRegistry.mockResolvedValue([]);
  });

  it("resolves the selected connection and passes its host to the registry adapter", async () => {
    const host = { id: "system-default.podman" };
    mocks.resolveConnectionHost.mockResolvedValue(host);

    await searchRegistryForConnection({
      term: "nginx",
      registry,
      filters: {},
      connectionId: "system-default.podman",
    });

    expect(mocks.resolveConnectionHost).toHaveBeenCalledWith("system-default.podman");
    expect(mocks.adapterHosts).toEqual([host]);
    expect(mocks.searchRegistry).toHaveBeenCalledWith({ term: "nginx", registry, filters: {} });
  });

  it("fails clearly when the selected connection no longer exists", async () => {
    mocks.resolveConnectionHost.mockResolvedValue(undefined);

    await expect(
      searchRegistryForConnection({
        term: "nginx",
        registry,
        filters: {},
        connectionId: "missing.connection",
      }),
    ).rejects.toThrow("No engine connection for missing.connection");
  });
});
