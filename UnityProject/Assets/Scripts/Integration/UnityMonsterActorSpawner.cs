using System;
using System.Collections.Generic;
using UnityEngine;

namespace YugiohRealisticDuel
{
    /// <summary>
    /// Creates one scene actor per duel card instance from Inspector-assigned,
    /// original or properly licensed prefabs. Commands select only registered IDs.
    /// </summary>
    public sealed class UnityMonsterActorSpawner : MonoBehaviour
    {
        [Serializable]
        public sealed class MonsterPrefabEntry
        {
            public string monsterId;
            public GameObject prefab;
        }

        [Serializable]
        public sealed class ZoneAnchorEntry
        {
            public string playerId;
            public string zoneId;
            public Transform anchor;
        }

        [SerializeField] private UnityMonsterCommandReceiver receiver;
        [SerializeField] private Transform actorParent;
        [SerializeField] private MonsterPrefabEntry[] monsterPrefabs =
            Array.Empty<MonsterPrefabEntry>();
        [SerializeField] private ZoneAnchorEntry[] zoneAnchors =
            Array.Empty<ZoneAnchorEntry>();

        private readonly Dictionary<string, GameObject> activeActors =
            new Dictionary<string, GameObject>(StringComparer.Ordinal);
        private readonly Dictionary<string, GameObject> prefabByMonster =
            new Dictionary<string, GameObject>(StringComparer.Ordinal);

        private void Awake()
        {
            prefabByMonster.Clear();
            foreach (MonsterPrefabEntry entry in monsterPrefabs)
            {
                if (entry == null || string.IsNullOrWhiteSpace(entry.monsterId) ||
                    entry.prefab == null || prefabByMonster.ContainsKey(entry.monsterId))
                    continue;
                prefabByMonster.Add(entry.monsterId, entry.prefab);
            }
        }

        /// <summary>
        /// Returns an existing actor or creates one for this card instance.
        /// Returns false when no prefab is configured or the requested zone is unknown.
        /// </summary>
        public bool SpawnOrGet(string actorId, string monsterId,
            string playerId, string zoneId)
        {
            if (string.IsNullOrWhiteSpace(actorId) || string.IsNullOrWhiteSpace(monsterId))
                return false;

            GameObject actor;
            if (!activeActors.TryGetValue(actorId, out actor) || actor == null)
            {
                GameObject prefab;
                if (!prefabByMonster.TryGetValue(monsterId, out prefab))
                    return false;

                Transform anchor = FindAnchor(playerId, zoneId);
                if (anchor == null) return false;

                actor = Instantiate(prefab, anchor.position, anchor.rotation,
                    actorParent != null ? actorParent : transform);
                actor.name = monsterId + " [" + actorId + "]";
                activeActors[actorId] = actor;

                UnityMonsterZoneMovement movement =
                    actor.GetComponent<UnityMonsterZoneMovement>();
                if (movement == null) movement = actor.AddComponent<UnityMonsterZoneMovement>();

                foreach (ZoneAnchorEntry entry in zoneAnchors)
                {
                    if (entry != null && entry.anchor != null)
                        movement.RegisterZone(entry.playerId, entry.zoneId, entry.anchor);
                }

                Animator animator = actor.GetComponentInChildren<Animator>();
                if (receiver == null)
                    receiver = FindObjectOfType<UnityMonsterCommandReceiver>();
                if (receiver == null)
                {
                    Destroy(actor);
                    activeActors.Remove(actorId);
                    return false;
                }
                receiver.RegisterActor(actorId, monsterId, actor.transform, animator);
            }

            UnityMonsterZoneMovement actorMovement =
                actor.GetComponent<UnityMonsterZoneMovement>();
            return actorMovement != null && actorMovement.MoveToZone(playerId, zoneId);
        }

        public bool Despawn(string actorId)
        {
            GameObject actor;
            if (!activeActors.TryGetValue(actorId, out actor)) return false;
            activeActors.Remove(actorId);
            if (actor != null) Destroy(actor);
            return true;
        }

        private Transform FindAnchor(string playerId, string zoneId)
        {
            foreach (ZoneAnchorEntry entry in zoneAnchors)
            {
                if (entry != null && entry.anchor != null &&
                    entry.playerId == playerId && entry.zoneId == zoneId)
                    return entry.anchor;
            }
            return null;
        }
    }
}
