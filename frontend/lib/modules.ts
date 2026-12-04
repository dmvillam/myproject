import { apiFetch } from "@/lib/api";

export type Module = {
  id: number;
  name: string;
  description: string | null;
  parentId: number | null;
  orderId: number;
  relativeHref: string | null;
  icon: string | null;
  key: string;
  path: string;
};

export type ApiModule = {
  id: number;
  name: string;
  description: string | null;
  parent_id: number | null;
  order_id: number;
  relative_href: string | null;
  icon: string | null;
  key: string;
  path: string;
};

type ModulesResponse = {
  modules: ApiModule[];
};

export function mapModule(module: ApiModule): Module {
  return {
    id: module.id,
    name: module.name,
    description: module.description,
    parentId: module.parent_id,
    orderId: module.order_id,
    relativeHref: module.relative_href,
    icon: module.icon,
    key: module.key,
    path: module.path,
  };
}

export async function listModules(signal?: AbortSignal): Promise<Module[]> {
  const data = await apiFetch<ModulesResponse>("/modules", { signal });

  return data.modules.map(mapModule);
}

export type NavigationGroup = {
  module: Module;
  children: Module[];
};

function byOrder(a: Module, b: Module): number {
  return a.orderId - b.orderId || a.id - b.id;
}

/**
 * Group the flat module list into root groups and their direct children.
 */
export function buildNavigation(modules: Module[]): NavigationGroup[] {
  const roots = modules
    .filter((module) => module.parentId === null)
    .sort(byOrder);

  return roots.map((root) => ({
    module: root,
    children: modules
      .filter((module) => module.parentId === root.id)
      .sort(byOrder),
  }));
}
