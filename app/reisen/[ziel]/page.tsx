import { DestinationLanding, destinationMetadata, destinationParams, type DestinationParams } from '@/components/seo/DestinationPages'

export const dynamicParams = false
export const generateStaticParams = () => destinationParams('de')
export const generateMetadata = (props: DestinationParams) => destinationMetadata('de', props)
export default function Page(props: DestinationParams) { return <DestinationLanding lang="de" {...props}/> }
