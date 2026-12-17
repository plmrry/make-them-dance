import { Admin } from "../admin";
export default function FileBrowser(props: PageProps<"/admin/files">) {
  return <Admin files searchParams={props.searchParams} />;
}
export type FileBrowser = typeof FileBrowser;
