import { queryOptions } from "@tanstack/react-query";
import { getDirectory, getAccount, getAdminData, getThread } from "./data.functions";

export const directoryQuery = queryOptions({
  queryKey: ["directory"],
  queryFn: () => getDirectory(),
  staleTime: 15000,
});
export const accountQuery = queryOptions({ queryKey: ["account"], queryFn: () => getAccount() });
export const adminQuery = queryOptions({ queryKey: ["admin"], queryFn: () => getAdminData() });
export const threadQuery = (id: string) =>
  queryOptions({ queryKey: ["thread", id], queryFn: () => getThread({ data: { id } }) });
