import assert from "node:assert/strict";
import { test } from "node:test";
import { localPicture } from "./picture.ts";
import type { HassEntity } from "./types.ts";

const st = (attributes: Record<string, unknown>) => ({ entity_id: "media_player.example", state: "playing", attributes }) as unknown as HassEntity;

test("a picture comes only from Home Assistant, or is inline", () => {
  for (const url of ["/api/media_player_proxy/media_player.example?token=1&cache=2", "data:image/png;base64,AAAA"]) assert.equal(localPicture(st({ entity_picture: url })), url);
  for (const url of ["https://covers.example.com/1.jpg", "//covers.example.com/1.jpg", "/\\covers.example.com/1.jpg", "/a.jpg);color:red", "data:text/html,x", 5, undefined]) assert.equal(localPicture(st({ entity_picture: url })), undefined, String(url));
  assert.equal(localPicture(undefined), undefined);
});

test("the local copy of a cover has priority over its address on another host", () => {
  assert.equal(localPicture(st({ entity_picture: "https://covers.example.com/1.jpg", entity_picture_local: "/api/media_player_proxy/x" })), "/api/media_player_proxy/x");
});
