# C4 Level 4: Code, Bhorsha Frontend

Not applicable: the app has no database, no ORM models and no domain entities. Its data types are the shapes of the Bhorsha API answers, for example `RideView` in `src/features/trips/types.ts` and `Payment` in `src/features/ledger/types.ts`. The API owns the entities, and a class diagram of these shapes would repeat its [domain model](https://github.com/ALPHAMAN-0/Bhorsha_Backend/blob/main/docs/03-c4-model/04-code.md).

The one part of this app with its own state and rules is the live state of the ops map. It is a plain reducer in `src/features/realtime/live-state.ts`, and `src/features/realtime/live-state.test.ts` shows each rule with an example.

**Evidence:** `src/features/trips/types.ts`, `src/features/ledger/types.ts`, `src/features/realtime/live-state.ts`
