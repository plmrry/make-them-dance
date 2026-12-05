import { Admin } from "./admin";

export default function AdminDefault() {
  return <Admin fallback />;
}
export type AdminDefault = typeof AdminDefault;
