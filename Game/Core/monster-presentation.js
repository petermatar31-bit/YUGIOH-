/**
 * Renderer-independent monster presentation controller.
 * A Unity/Unreal/WebGL adapter can translate these commands into actual
 * model, rig, animation, VFX, and audio operations.
 *
 * This module does NOT render 3D graphics or provide copyrighted assets.
 */

const ALLOWED_ACTIONS = new Set([
  "idle", "walk", "turn", "summon", "attack", "damage_reaction", "victory", "defeat", "destruction", "despawn"
]);

export function createMonsterPresentationRegistry() {
  const profiles = new Map();
  return {
    register(profile) {
      if (!profile?.monster_id) throw new Error("monster_id is required.");
      if (profiles.has(profile.monster_id)) throw new Error("Monster profile already registered.");
      profiles.set(profile.monster_id, structuredClone(profile));
    },
    get(monsterId) {
      const profile = profiles.get(monsterId);
      return profile ? structuredClone(profile) : null;
    },
    has(monsterId) {
      return profiles.has(monsterId);
    }
  };
}

export function createMonsterActor(monsterId, registry) {
  const profile = registry.get(monsterId);
  if (!profile) throw new Error(`No presentation profile for ${monsterId}`);
  return {
    monsterId,
    state: "idle",
    command(action, payload = {}) {
      if (!ALLOWED_ACTIONS.has(action)) throw new Error(`Unsupported monster action: ${action}`);
      const animation = profile.animation_set?.[action];
      const command = {
        monsterId,
        action,
        animation: Array.isArray(animation) ? animation[0] ?? null : animation ?? null,
        vfxProfile: profile.vfx_profile ?? null,
        audioProfile: profile.audio_profile ?? null,
        payload: structuredClone(payload)
      };
      this.state = action;
      return command;
    }
  };
}
