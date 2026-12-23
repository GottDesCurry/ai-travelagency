import { DestinationLanding, destinationMetadata, destinationParams, type DestinationParams } from '@/components/seo/DestinationPages'

export const dynamicParams = false
export const generateStaticParams = () => destinationParams('it')
export const generateMetadata = (props: DestinationParams) => destinationMetadata('it', props)
export default function Page(props: DestinationParams) { return <DestinationLanding lang="it" {...props}/> }
