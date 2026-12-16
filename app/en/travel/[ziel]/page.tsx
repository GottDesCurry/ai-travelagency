import { DestinationLanding, destinationMetadata, destinationParams, type DestinationParams } from '@/components/seo/DestinationPages'

export const dynamicParams = false
export const generateStaticParams = () => destinationParams('en')
export const generateMetadata = (props: DestinationParams) => destinationMetadata('en', props)
export default function Page(props: DestinationParams) { return <DestinationLanding lang="en" {...props}/> }
