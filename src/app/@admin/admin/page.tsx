import { Admin } from "./admin";
export default function AdminPage(props: PageProps<"/admin">) {
  return <Admin searchParams={props.searchParams} />;
}
export type AdminPage = typeof AdminPage;
