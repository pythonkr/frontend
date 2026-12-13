import type {
  AdminSchemaDefinition,
  DashboardChartDataResponse,
  DashboardChartDefinition,
  GoogleOAuth2AccessTokenResponseSchema,
  ModificationAuditPreviewSchema,
  ModificationAuditSchema,
  OpenAPISchema,
  OrderNotificationPreviewSchema,
  OrderNotificationRequestSchema,
  OrderNotificationSendResultSchema,
  OrderNotificationTarget,
  OrderProductTagAssignAction,
  OrderProductTagAssignResultSchema,
  PageSectionBulkUpdateSchema,
  PageSectionSchema,
  PaginatedListResponse,
  PublicFileSchema,
  SelectablesResponse,
  TimetableReadResult,
  TimetableSavePayload,
  TimetableSaveResult,
  TimetableSchema,
  UserMergeHistoryDetailSchema,
  UserMergeRequestSchema,
  UserResetPasswordResponseSchema,
  UserSchema,
} from "@frontend/common/schemas/backendAdminAPI";

import { type BackendAPIClient, BackendAPIClientError } from "./client";

export const me = (client: BackendAPIClient) => async () => {
  try {
    return await client.get<UserSchema>("v1/admin-api/user/userext/me/");
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (_) {
    return null;
  }
};

export const signOut = (client: BackendAPIClient) => () => client.delete<void>("v1/admin-api/user/userext/signout/");

export const resetUserPassword = (client: BackendAPIClient, id: string) => () =>
  client.delete<UserResetPasswordResponseSchema>(`v1/admin-api/user/userext/${id}/password/`);

export const listPaginated =
  <T>(client: BackendAPIClient, app: string, resource: string, params?: Record<string, string>) =>
  () =>
    client.get<PaginatedListResponse<T>>(`v1/admin-api/${app}/${resource}/`, { params });

export const listAll =
  <T>(client: BackendAPIClient, app: string, resource: string, params?: Record<string, string>) =>
  async (): Promise<T[]> => {
    const items: T[] = [];
    for (let page = 1; ; page += 1) {
      const data = await client.get<PaginatedListResponse<T>>(`v1/admin-api/${app}/${resource}/`, {
        params: { ...params, page: String(page), page_size: "200" },
      });
      items.push(...data.results);
      if (!data.next) break;
    }
    return items;
  };

export const retrieve =
  <T>(client: BackendAPIClient, app: string, resource: string, id: string) =>
  () => {
    if (!id) return Promise.resolve(null);
    return client.get<T>(`v1/admin-api/${app}/${resource}/${id}/`);
  };

export const create =
  <T>(client: BackendAPIClient, app: string, resource: string) =>
  (data: Omit<T, "id">) =>
    client.post<T, Omit<T, "id">>(`v1/admin-api/${app}/${resource}/`, data);

export const update =
  <T>(client: BackendAPIClient, app: string, resource: string, id: string) =>
  (data: Omit<T, "id">) =>
    client.patch<T, Omit<T, "id">>(`v1/admin-api/${app}/${resource}/${id}/`, data);

export const updatePrepared =
  <T extends { id: string }>(client: BackendAPIClient, app: string, resource: string) =>
  (data: T) =>
    client.patch<T, Omit<T, "id">>(`v1/admin-api/${app}/${resource}/${data.id}/`, data);

export const remove = (client: BackendAPIClient, app: string, resource: string, id: string) => () =>
  client.delete<void>(`v1/admin-api/${app}/${resource}/${id}/`);

export const removePrepared = (client: BackendAPIClient, app: string, resource: string) => (id: string) =>
  client.delete<void>(`v1/admin-api/${app}/${resource}/${id}/`);

export const schema = (client: BackendAPIClient, app: string, resource: string) => () =>
  client.get<AdminSchemaDefinition>(`v1/admin-api/${app}/${resource}/json-schema/`);

export const uploadPublicFile = (client: BackendAPIClient) => (file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  return client.post<PublicFileSchema, FormData>(`v1/admin-api/file/publicfile/upload/`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

const parseVersion = (etag: unknown): string => (typeof etag === "string" ? etag.replace(/^W\//, "").replaceAll('"', "") : "");
const timetableUrl = (eventId: string) => `v1/admin-api/event/presentation/timetable/${eventId}/`;

export const getTimetable = (client: BackendAPIClient, eventId: string) => async (): Promise<TimetableReadResult> => {
  const response = await client.getResponse<TimetableSchema>(timetableUrl(eventId));
  return { ...response.data, version: parseVersion(response.headers["etag"]) };
};

export const getTimetableVersion = (client: BackendAPIClient, eventId: string) => async (): Promise<string> =>
  parseVersion((await client.headResponse(timetableUrl(eventId))).headers["etag"]);

// 버전 불일치 시 서버가 412 + 현재 상태를 반환 — throw 대신 conflict=true 로 표면화.
export const saveTimetable =
  (client: BackendAPIClient, eventId: string, version: string) =>
  async (payload: TimetableSavePayload): Promise<TimetableSaveResult> => {
    const response = await client.putResponse<TimetableSchema, TimetableSavePayload>(timetableUrl(eventId), payload, {
      headers: { "If-Match": version },
      validateStatus: (status) => (status >= 200 && status < 300) || status === 412,
    });
    return { ...response.data, version: parseVersion(response.headers["etag"]), conflict: response.status === 412 };
  };

export const listSections = (client: BackendAPIClient, pageId: string) => () => {
  if (!pageId) return Promise.resolve([]);
  return client.getList<PageSectionSchema>(`v1/admin-api/cms/page/${pageId}/section/`);
};

export const selectables = (client: BackendAPIClient, app: string, resource: string) => () =>
  client.get<SelectablesResponse>(`v1/admin-api/${app}/${resource}/selectables/`);

export const openApiSchema = (client: BackendAPIClient) => () => client.get<OpenAPISchema>("api/schema/v1/", { params: { format: "json" } });

export const bulkUpdateSections = (client: BackendAPIClient, pageId: string) => (data: { sections: PageSectionBulkUpdateSchema[] }) =>
  client.put<PageSectionSchema[], { sections: PageSectionBulkUpdateSchema[] }>(`v1/admin-api/cms/page/${pageId}/section/bulk-update/`, data);

export const approveModificationAudit = (client: BackendAPIClient, id: string) => (reason?: string | null) =>
  client.patch<ModificationAuditSchema, { reason?: string | null }>(`v1/admin-api/participant_portal_api/modificationaudit/${id}/approve/`, {
    reason: reason ?? null,
  });

export const rejectModificationAudit = (client: BackendAPIClient, id: string) => (reason?: string | null) =>
  client.patch<ModificationAuditSchema, { reason?: string | null }>(`v1/admin-api/participant_portal_api/modificationaudit/${id}/reject/`, {
    reason: reason ?? null,
  });

export const previewModificationAudit =
  <T>(client: BackendAPIClient, id: string) =>
  () =>
    client.get<ModificationAuditPreviewSchema<T>>(`v1/admin-api/participant_portal_api/modificationaudit/${id}/preview/`);

export const renderTemplate =
  (client: BackendAPIClient, app: string, resource: string) =>
  ({ id, context }: { id: string; context: Record<string, unknown> }) =>
    client.post<string, { context: Record<string, unknown> }>(`v1/admin-api/${app}/${resource}/${id}/render/`, { context });

export const retryHistory = (client: BackendAPIClient, app: string, resource: string, id: string) => () =>
  client.post<unknown, undefined>(`v1/admin-api/${app}/${resource}/${id}/retry/`, undefined);

export const retrySentTo = (client: BackendAPIClient, app: string, resource: string, id: string, sentToId: string) => () =>
  client.post<unknown, undefined>(`v1/admin-api/${app}/${resource}/${id}/sent-to/${sentToId}/retry/`, undefined);

export const renderSentTo = (client: BackendAPIClient, app: string, resource: string, id: string, sentToId: string) => () =>
  client.get<string>(`v1/admin-api/${app}/${resource}/${id}/sent-to/${sentToId}/render/`);

export const issueGoogleOAuth2AccessToken = (client: BackendAPIClient, id: string) => () =>
  client.post<GoogleOAuth2AccessTokenResponseSchema, undefined>(`v1/admin-api/external_api/googleoauth2/${id}/access-token/`, undefined);

export const exportOrders = (client: BackendAPIClient) => (params: Record<string, string>) =>
  client.post<Blob, null>("v1/admin-api/shop/order/export/", null, { params, responseType: "blob" });

export const orderImportTemplate = (client: BackendAPIClient) => (productId: string) =>
  client.get<string>("v1/admin-api/shop/order/import-template/", { params: { product_id: productId }, responseType: "text" });

export const importOrders = (client: BackendAPIClient) => (csvFile: File) => {
  const formData = new FormData();
  formData.append("csv_file", csvFile);
  return client.post<void, FormData>("v1/admin-api/shop/order/import/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export type OrderImportRowError = { row: number; messages: string[] };

export const extractOrderImportRowErrors = (error: unknown): OrderImportRowError[] | null => {
  if (!(error instanceof BackendAPIClientError) || error.detail.type !== "validation_error") return null;

  const messagesByRow = new Map<number, string[]>();
  for (const { attr, detail } of error.detail.errors) {
    const [rowIndex, ...fieldPath] = (attr ?? "").split(".");
    const row = Number(rowIndex);
    if (!fieldPath.length || !Number.isInteger(row)) return null;

    const field = fieldPath.join(".");
    const message = field === "non_field_errors" ? detail : `${field}: ${detail}`;
    messagesByRow.set(row, [...(messagesByRow.get(row) ?? []), message]);
  }
  if (!messagesByRow.size) return null;

  // 헤더를 제외한 데이터 행 번호(1-based)로 노출.
  return [...messagesByRow.entries()].sort(([a], [b]) => a - b).map(([row, messages]) => ({ row: row + 1, messages }));
};

// 발송 대상은 body 가 아니라 query params (filterset) 로 지정한다.
// order-notifications 는 주문 단위(수신자=주문자, OrderAdminFilterSet),
// order-product-notifications 는 상품 단위(수신자=참가자, OrderProductRelationAdminFilterSet) — filterset 키가 서로 다르다.
type OrderNotificationArgs = { params: Record<string, string>; data: OrderNotificationRequestSchema };

const orderNotificationUrl = (target: OrderNotificationTarget, action: string) => `v1/admin-api/shop/${target}/${action}/`;

export const previewOrderNotification =
  (client: BackendAPIClient, target: OrderNotificationTarget) =>
  ({ params, data }: OrderNotificationArgs) =>
    client.post<OrderNotificationPreviewSchema, OrderNotificationRequestSchema>(orderNotificationUrl(target, "preview"), data, { params });

// filterset 에 걸린 첫 대상의 context 로 렌더한 HTML.
export const renderOrderNotification =
  (client: BackendAPIClient, target: OrderNotificationTarget) =>
  ({ params, data }: OrderNotificationArgs) =>
    client.post<string, OrderNotificationRequestSchema>(orderNotificationUrl(target, "render"), data, { params });

export const sendOrderNotification =
  (client: BackendAPIClient, target: OrderNotificationTarget) =>
  ({ params, data }: OrderNotificationArgs) =>
    client.post<OrderNotificationSendResultSchema, OrderNotificationRequestSchema>(orderNotificationUrl(target, "send"), data, { params });

// 태그 부착/해제 대상도 body 가 아니라 OrderProductRelationAdminFilterSet query params 로 지정한다.
// 백엔드는 조건이 하나도 없으면 400 — 실수로 전체가 태깅되는 것을 막기 위함이다.
export const assignOrderProductTag =
  (client: BackendAPIClient) =>
  ({ tagId, action, params }: { tagId: string; action: OrderProductTagAssignAction; params: Record<string, string> }) =>
    client.post<OrderProductTagAssignResultSchema, undefined>(`v1/admin-api/shop/orderproductrelationtag/${tagId}/${action}/`, undefined, { params });

export const listDashboardCharts = (client: BackendAPIClient) => () => client.getList<DashboardChartDefinition>("v1/admin-api/dashboard/charts/");

export const fetchDashboardChartData = (client: BackendAPIClient, endpoint: string) => (params: Record<string, unknown>) =>
  client.post<DashboardChartDataResponse, { params: Record<string, unknown> }>(endpoint, { params });

export const previewUserMerge = (client: BackendAPIClient) => (data: UserMergeRequestSchema) =>
  client.post<UserMergeHistoryDetailSchema, UserMergeRequestSchema>("v1/admin-api/user/usermergehistory/preview/", data);

export const revertUserMerge = (client: BackendAPIClient, id: string) => () =>
  client.post<UserMergeHistoryDetailSchema, undefined>(`v1/admin-api/user/usermergehistory/${id}/revert/`, undefined);
