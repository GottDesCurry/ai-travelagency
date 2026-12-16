import { RouteLanding, routeMetadata, routeParams, type RouteParams } from '@/components/seo/RoutePages'

export const dynamicParams = false
export const generateStaticParams = () => routeParams('de')
export const generateMetadata = (props: RouteParams) => routeMetadata('de', props)
export default function Page(props: RouteParams) { return <RouteLanding lang="de" {...props}/> }
