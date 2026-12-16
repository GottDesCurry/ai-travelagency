import { RouteLanding, routeMetadata, routeParams, type RouteParams } from '@/components/seo/RoutePages'

export const dynamicParams = false
export const generateStaticParams = () => routeParams('fr')
export const generateMetadata = (props: RouteParams) => routeMetadata('fr', props)
export default function Page(props: RouteParams) { return <RouteLanding lang="fr" {...props}/> }
