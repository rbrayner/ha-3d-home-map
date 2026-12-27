// The picture of an entity: a cover, a camera, a person. Some integrations give the address of a cover on another
// host. The browser must not contact that host, so only the copy of Home Assistant counts.

import type { HassEntity } from "./types.ts";

export function localPicture(st: HassEntity | null | undefined): string | undefined {
  for (const url of [st?.attributes.entity_picture_local, st?.attributes.entity_picture]) {
    if (typeof url === "string" && /^(?:\/(?![/\\])|data:image\/)[^"'()\\\s]*$/.test(url)) return url;
  }
  return undefined;
}
