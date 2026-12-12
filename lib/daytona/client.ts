import{Daytona} from "@daytona/sdk"
if(!process.env.NEXT_PUBLIC_DAYTONA_API_KEY){
  throw new Error("Missing NEXT_PUBLIC_DAYTONA_API_KEY environment variable")
}
export const daytonaClient = new Daytona()