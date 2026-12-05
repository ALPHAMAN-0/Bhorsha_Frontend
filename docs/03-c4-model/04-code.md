# C4 Level 4: Code, Bhorsha Frontend

Not applicable: the app has no database, no ORM models and no domain entities. Its data types are the shapes of the Bhorsha API responses (for example `User`, `DriverReview` and `Vehicle` in `src/features/identity/types.ts` and `src/features/fleet/types.ts`), and the API owns the entities. A class diagram of those shapes would repeat the backend's model. Read the types in the source files when you need them.

**Evidence:** `src/features/identity/types.ts`, `src/features/fleet/types.ts`, `src/features/ledger/types.ts` (empty, to-do), `README.md`
