# Redux layer

RTK Query + axios, following the luxol convention.

- `slices/baseApi.ts` is the single `createApi`; every `slices/*Api.ts` adds endpoints with `injectEndpoints`.
- `config/apiRoutes.ts` holds every route; `config/axiosBaseQuery.ts` sends the bearer token and unwraps the `{ success, message, data }` envelope.
- `types/*` are the request and response shapes, one file per feature.
- Client state lives in `session`, `clock` and `allocationDraft` slices. `hooks.ts` has the typed hooks.

## Backend

Set `EXPO_PUBLIC_API_URL` to the NestJS base URL (for example `https://api.example.com/v1`) to use the real backend.
Leave it unset to run against the in-memory mock in `mock/`, which serves the same routes and envelope
through an axios adapter. In mock mode any login opens the demo account and any 6-digit code is accepted.
The `/dev/*` routes exist only in the mock.
