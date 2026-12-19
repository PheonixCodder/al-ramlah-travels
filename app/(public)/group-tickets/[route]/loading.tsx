import * as React from "react"
import { GroupTicketsExplorerSkeleton } from "@/components/public/group-tickets-explorer"

export default function GroupTicketCorridorLoading(): React.ReactElement {
  return <GroupTicketsExplorerSkeleton showBackLink />
}
