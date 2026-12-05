import MainPage from "#/app/(main)/page";

export default async function ConsentPage(props: PageProps<"/image/[imageId]/run/[runId]/consent">) {
  return <MainPage {...props} consent />;
}