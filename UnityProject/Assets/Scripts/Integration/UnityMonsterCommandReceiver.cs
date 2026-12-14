using System;
using System.Collections.Generic;
using UnityEngine;

namespace YugiohRealisticDuel
{
    /// <summary>
    /// Receives presentation-only JSON commands. It must never change duel rules,
    /// card locations, life points, chain state, or battle outcomes.
    /// Attach this component to a scene object and register actors in the Inspector.
    /// </summary>
    public sealed class UnityMonsterCommandReceiver : MonoBehaviour
    {
        [Serializable]
        private sealed class CommandPayload
        {
            public string zone;
            public string playerId;
            public string targetCardId;
            public string attackerControllerId;
        }

        [Serializable]
        private sealed class CommandEnvelope
        {
            public string protocol;
            public int protocolVersion;
            public long sequence;
            public string kind;
            public string monsterId;
            public string actorId;
            public string action;
            public string animation;
            public string vfxProfile;
            public string audioProfile;
            public CommandPayload payload;
        }

        [Serializable]
        public sealed class ActorBinding
        {
            public string actorId;
            public string monsterId;
            public Transform actorRoot;
            public Animator animator;
        }

        [SerializeField] private ActorBinding[] actors = Array.Empty<ActorBinding>();
        [SerializeField] private bool logAcceptedCommands;

        private readonly Dictionary<string, ActorBinding> actorMap =
            new Dictionary<string, ActorBinding>(StringComparer.Ordinal);
        private long lastSequence;

        private static readonly HashSet<string> AllowedActions = new HashSet<string>(
            new[] { "idle", "walk", "turn", "summon", "attack",
                    "damage_reaction", "victory", "defeat", "destruction", "despawn" },
            StringComparer.Ordinal);

        private void Awake()
        {
            actorMap.Clear();
            foreach (ActorBinding binding in actors)
            {
                if (binding == null ||
                    string.IsNullOrWhiteSpace(binding.actorId) &&
                    string.IsNullOrWhiteSpace(binding.monsterId) ||
                    binding.actorRoot == null && binding.animator == null)
                    continue;

                // Instance identity is preferred; profile ID remains a legacy fallback.
                string key = string.IsNullOrWhiteSpace(binding.actorId)
                    ? binding.monsterId : binding.actorId;
                if (!actorMap.ContainsKey(key))
                    actorMap.Add(key, binding);
            }
        }

        /// <summary>
        /// Entry point for a future transport (WebSocket, local bridge, or test).
        /// Pass one complete JSON command envelope per call.
        /// </summary>
        /// <summary>
        /// Unity WebGL SendMessage entry point. SendMessage ignores return values,
        /// so this wrapper intentionally returns void.
        /// </summary>
        public void ReceiveJsonFromWebGL(string json)
        {
            ReceiveJson(json);
        }

        public bool ReceiveJson(string json)
        {
            if (string.IsNullOrWhiteSpace(json))
                return Reject("Empty command.");

            CommandEnvelope command;
            try
            {
                command = JsonUtility.FromJson<CommandEnvelope>(json);
            }
            catch (Exception exception)
            {
                return Reject("Invalid JSON: " + exception.Message);
            }

            if (command == null)
                return Reject("Command could not be parsed.");
            if (command.protocol != "yugioh-unity" || command.protocolVersion != 1)
                return Reject("Unsupported protocol or version.");
            if (command.kind != "monster_command")
                return Reject("Unsupported command kind.");
            if (command.sequence <= lastSequence)
                return Reject("Duplicate or out-of-order sequence.");
            if (string.IsNullOrWhiteSpace(command.monsterId))
                return Reject("Missing monsterId.");
            if (!AllowedActions.Contains(command.action))
                return Reject("Unsupported action.");

            bool actorPlacedBySpawner = false;
            if (command.action == "summon" && command.payload != null &&
                !string.IsNullOrWhiteSpace(command.actorId) &&
                !string.IsNullOrWhiteSpace(command.payload.playerId) &&
                !string.IsNullOrWhiteSpace(command.payload.zone))
            {
                UnityMonsterActorSpawner spawner =
                    GetComponent<UnityMonsterActorSpawner>();
                if (spawner != null)
                {
                    actorPlacedBySpawner = spawner.SpawnOrGet(command.actorId, command.monsterId,
                        command.payload.playerId, command.payload.zone);
                }
            }

            ActorBinding binding;
            string actorKey = string.IsNullOrWhiteSpace(command.actorId)
                ? command.monsterId : command.actorId;
            bool hasInstanceId = !string.IsNullOrWhiteSpace(command.actorId);
            if (!actorMap.TryGetValue(actorKey, out binding) &&
                (hasInstanceId || !actorMap.TryGetValue(command.monsterId, out binding)))
                return Reject("No registered actor for actorId/monsterId: " + actorKey);

            // Commit sequence only after envelope and actor validation succeed.
            lastSequence = command.sequence;

            if (command.action == "despawn")
            {
                UnityMonsterActorSpawner spawner = GetComponent<UnityMonsterActorSpawner>();
                if (spawner != null && !string.IsNullOrWhiteSpace(command.actorId))
                    spawner.Despawn(command.actorId);
                actorMap.Remove(actorKey);
                return true;
            }

            Animator targetAnimator = binding.animator;
            if (targetAnimator == null && binding.actorRoot != null)
            {
                UnityMonsterModelBinding modelBinding =
                    binding.actorRoot.GetComponent<UnityMonsterModelBinding>();
                if (modelBinding != null) targetAnimator = modelBinding.Animator;
            }

            if (binding.actorRoot != null && command.payload != null &&
                !string.IsNullOrWhiteSpace(command.payload.zone) &&
                !string.IsNullOrWhiteSpace(command.payload.playerId))
            {
                UnityMonsterZoneMovement movement =
                    binding.actorRoot.GetComponent<UnityMonsterZoneMovement>();
                if (movement != null)
                {
                    if (command.action == "turn")
                        movement.TurnToZone(command.payload.playerId, command.payload.zone);
                    else if (!actorPlacedBySpawner &&
                        (command.action == "summon" || command.action == "walk"))
                        movement.MoveToZone(command.payload.playerId, command.payload.zone);
                }
            }

            bool attackQueuedAfterTurn = false;
            if (command.action == "attack" && binding.actorRoot != null &&
                command.payload != null &&
                !string.IsNullOrWhiteSpace(command.payload.targetCardId))
            {
                ActorBinding targetBinding;
                if (actorMap.TryGetValue(command.payload.targetCardId, out targetBinding) &&
                    targetBinding != null && targetBinding.actorRoot != null)
                {
                    UnityMonsterZoneMovement movement =
                        binding.actorRoot.GetComponent<UnityMonsterZoneMovement>();
                    if (movement != null)
                    {
                        // Do not overlap the attack trigger with the turn.
                        // If turning cannot start, preserve the immediate attack fallback.
                        attackQueuedAfterTurn = movement.TurnToward(targetBinding.actorRoot,
                            () => DispatchActorAction(binding, targetAnimator, command));
                    }
                }
            }

            if (!attackQueuedAfterTurn)
                DispatchActorAction(binding, targetAnimator, command);
            if (logAcceptedCommands)
                Debug.Log("Accepted presentation command " + command.sequence +
                          ": " + command.monsterId + " / " + command.action, this);
            return true;
        }

        /// <summary>Registers a scene actor without requiring an Animator Controller.</summary>
        public void RegisterActor(string monsterId, Transform actorRoot, Animator animator = null)
        {
            RegisterActor(monsterId, monsterId, actorRoot, animator);
        }

        /// <summary>Registers one card instance independently of its monster profile.</summary>
        public void RegisterActor(string actorId, string monsterId,
            Transform actorRoot, Animator animator = null)
        {
            if (string.IsNullOrWhiteSpace(actorId) || string.IsNullOrWhiteSpace(monsterId) ||
                (actorRoot == null && animator == null))
                throw new ArgumentException("Actor ID, monster ID, and actor reference are required.");

            actorMap[actorId] = new ActorBinding
            {
                actorId = actorId,
                monsterId = monsterId,
                actorRoot = actorRoot,
                animator = animator
            };
        }

        private static void DispatchActorAction(ActorBinding binding,
            Animator targetAnimator, CommandEnvelope command)
        {
            if (targetAnimator != null)
                DispatchAnimation(targetAnimator, command);
            else if (binding.actorRoot != null)
            {
                UnityPrototypeMonsterActor prototypeActor =
                    binding.actorRoot.GetComponent<UnityPrototypeMonsterActor>();
                if (prototypeActor != null) prototypeActor.PlayAction(command.action);
            }
        }

        private static void DispatchAnimation(Animator animator, CommandEnvelope command)
        {
            // Animation names are allow-listed through the Animator Controller.
            // Never load a controller, clip, prefab, or file path from the message.
            if (!string.IsNullOrEmpty(command.animation) &&
                HasParameter(animator, command.animation, AnimatorControllerParameterType.Trigger))
            {
                animator.ResetTrigger(command.animation);
                animator.SetTrigger(command.animation);
                return;
            }

            // Safe fallback: map known actions to fixed trigger names.
            string fallback = FallbackTrigger(command.action);
            if (!string.IsNullOrEmpty(fallback) &&
                HasParameter(animator, fallback, AnimatorControllerParameterType.Trigger))
            {
                animator.ResetTrigger(fallback);
                animator.SetTrigger(fallback);
            }
        }

        private static bool HasParameter(Animator animator, string name,
            AnimatorControllerParameterType type)
        {
            foreach (AnimatorControllerParameter parameter in animator.parameters)
                if (parameter.name == name && parameter.type == type)
                    return true;
            return false;
        }

        private static string FallbackTrigger(string action)
        {
            switch (action)
            {
                case "idle": return "Idle";
                case "walk": return "Walk";
                case "turn": return "Turn";
                case "summon": return "Summon";
                case "attack": return "Attack";
                case "damage_reaction": return "Damage";
                case "victory": return "Victory";
                case "defeat": return "Defeat";
                case "destruction": return "Destruction";
                default: return null;
            }
        }

        private bool Reject(string reason)
        {
            Debug.LogWarning("Unity presentation command rejected: " + reason, this);
            return false;
        }
    }
}
