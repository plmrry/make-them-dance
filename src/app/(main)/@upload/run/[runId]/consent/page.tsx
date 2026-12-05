import UploadPage from "#/app/(main)/@upload/page";

export default function UploadConsentPage(
  props: PageProps<"/run/[runId]/consent">,
) {
  return <UploadPage consent params={props.params} />;
}
export type UploadConsentPage = typeof UploadConsentPage;
