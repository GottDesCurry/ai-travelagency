import { RouteLanding, routeMetadata, routeParams, type RouteParams } from '@/components/seo/RoutePages'

export const dynamicParams = false
export const generateStaticParams = () => routeParams('en')
export const generateMetadata = (props: RouteParams) => routeMetadata('en', props)
export default function Page(props: RouteParams) { return <RouteLanding lang="en" {...props}/> }
