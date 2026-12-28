import { API_ROUTES } from "../config/apiRoutes";
import type {
  ApiSuccess,
  CreatePocketRequest,
  ListPocketsResponse,
  Pocket,
  PocketDetail,
} from "../types";
import baseApi from "./baseApi";

/**
 * Pockets — named purposes (Feeding, Wifi, Rent). A pocket starts empty and is
 * funded only by allocating from the Pouch (see pouchApi.fundPocket).
 *
 *  GET  /pockets       listPockets
 *  POST /pockets       createPocket
 *  GET  /pockets/:id   getPocket     (balances, schedules and recent activity)
 */
export const pocketsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listPockets: builder.query<ApiSuccess<ListPocketsResponse>, void>({
      query: () => ({ url: API_ROUTES.pockets.list, method: "GET" }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.pockets.map((p) => ({ type: "Pockets" as const, id: p.pocket.id })),
              { type: "Pockets" as const, id: "LIST" },
            ]
          : [{ type: "Pockets" as const, id: "LIST" }],
    }),

    createPocket: builder.mutation<ApiSuccess<Pocket>, CreatePocketRequest>({
      query: (body) => ({ url: API_ROUTES.pockets.create, method: "POST", data: body }),
      invalidatesTags: [{ type: "Pockets", id: "LIST" }, "Overview"],
    }),

    getPocket: builder.query<ApiSuccess<PocketDetail>, string>({
      query: (id) => ({ url: API_ROUTES.pockets.detail(id), method: "GET" }),
      providesTags: (result, error, id) => [{ type: "Pockets", id }],
    }),
  }),
});

export const { useListPocketsQuery, useCreatePocketMutation, useGetPocketQuery } = pocketsApi;
