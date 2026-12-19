# Play review

Review the running build against the original brief. Use the host's browser or the [local playtesting tools](../../../../../harness/README.md#local-playtesting) to gather frames, input sequences, errors and state observations. Interpret how these affect the player's experience. A completion trace establishes a path through the game. Enjoyment and clarity need observation and judgment.

## Observe before redesigning

Start a fresh session and try the first action using only what the screen communicates. Note the intended action, the visible cue and the actual result. Try a credible alternative or mistake. Preserve a screenshot or short replay at the point where understanding or control breaks down.

An optional separate reviewer can receive the original request, build URL and device. Let them play without the creator's explanation first. Their observed confusion can expose assumptions in the design. Distinguish an independent observation from the creator replaying a known solution.

## Ask a question the play can answer

- **Clarity.** Can a first-time player identify the goal, act and explain the result? Observe the first hesitation before adding instructions.
- **Control.** Does the same intention produce a predictable effect? Try near misses, interrupted input, a fast second action and recovery.
- **Decisions.** Do two reasonable approaches lead to a visible difference? Try changing order, timing or target. Trace the rule behind the outcome.
- **Progression.** Does a later situation ask for a new use of a learned skill? Compare it with the earlier input sequence.
- **Pacing.** How much time is spent acting, waiting and repeating mastered content? Look for delays that interrupt an otherwise useful loop.

Choose the questions relevant to this game. A deliberate quiz or relaxing activity has different design goals from a demanding action game.

## Make the observation actionable

For example, a player repeatedly drops a valve handle beside its socket. The target is visible, but the accepted area is smaller than the drawn opening. Reproduce the miss, align the accepted area with the visible cue, then repeat the same gesture and a valid edge case. This diagnosis explains both the symptom and the proposed change.

If two routes always yield the same result, inspect whether routing changes state or only triggers an animation. If the rule works but its effect is hidden, improve presentation. Change the layer responsible for the observed failure.

## Check the final result

Try a route that bypasses the intended tradeoff. For an escort game, compare normal movement with continuous sprinting from the same start. For a short turn game, check whether the highest advertised rank can actually be earned under the final rules. Compare the final visible counters with the outcome. Play through Next and Retry. For a supplied list, check the items that can actually appear across levels against the original list.

## Recheck and report the limits

Repeat the failing interaction after the edit and test the nearby successful path. Keep a clear record of what was played, what was read in source and what remains unvisited. A browser launch error provides no evidence about gameplay. Use the diagnostic output to repair the runtime or try an available host browser, then resume play.

For comparisons, keep the brief, model, budget and relevant environment consistent. Report individual runs and variation. A single successful game can motivate another trial. It cannot establish a stable quality advantage.
