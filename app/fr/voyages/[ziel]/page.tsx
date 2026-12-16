import { DestinationLanding, destinationMetadata, destinationParams, type DestinationParams } from '@/components/seo/DestinationPages'

export const dynamicParams = false
export const generateStaticParams = () => destinationParams('fr')
export const generateMetadata = (props: DestinationParams) => destinationMetadata('fr', props)
export default function Page(props: DestinationParams) { return <DestinationLanding lang="fr" {...props}/> }
