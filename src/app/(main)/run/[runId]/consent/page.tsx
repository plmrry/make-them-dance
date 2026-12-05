import MainPage from "#/app/(main)/page";

export default async function ConsentPage(props: PageProps<"/run/[runId]/consent">) {
  return <MainPage {...props} consent />;
}