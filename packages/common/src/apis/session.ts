import type { SessionSchema } from "@frontend/common/schemas/backendSessionAPI";

import type { BackendAPIClient } from "./client";

export const sessionList = (client: BackendAPIClient) => async () => {
  return await client.getList<SessionSchema>("v1/event/presentation/");
};

export const sessionFilteredList = (client: BackendAPIClient, categoryName: string) => async () => {
  return await client.getList<SessionSchema>(`v1/event/presentation/?category=${categoryName}`);
};
