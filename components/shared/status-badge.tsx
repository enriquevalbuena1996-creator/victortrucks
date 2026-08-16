import { cn } from "@/lib/utils"
import type { RouteStatus, WorkerStatus, TruckStatus, ContractorStatus } from "@/lib/types"
import {
  routeStatusLabels,
  routeStatusStyles,
  workerStatusLabels,
  workerStatusStyles,
  truckStatusLabels,
  truckStatusStyles,
  contractorStatusLabels,
  contractorStatusStyles,
  workerStatusDot,
} from "@/lib/labels"

const base =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"

export function RouteStatusBadge({ status, className }: { status: RouteStatus; className?: string }) {
  return <span className={cn(base, routeStatusStyles[status], className)}>{routeStatusLabels[status]}</span>
}

export function WorkerStatusBadge({ status, className }: { status: WorkerStatus; className?: string }) {
  return (
    <span className={cn(base, workerStatusStyles[status], className)}>
      <span className={cn("size-1.5 rounded-full", workerStatusDot[status])} aria-hidden />
      {workerStatusLabels[status]}
    </span>
  )
}

export function TruckStatusBadge({ status, className }: { status: TruckStatus; className?: string }) {
  return <span className={cn(base, truckStatusStyles[status], className)}>{truckStatusLabels[status]}</span>
}

export function ContractorStatusBadge({ status, className }: { status: ContractorStatus; className?: string }) {
  return <span className={cn(base, contractorStatusStyles[status], className)}>{contractorStatusLabels[status]}</span>
}

export function StatusDot({ status, className }: { status: WorkerStatus; className?: string }) {
  return <span className={cn("size-2.5 rounded-full", workerStatusDot[status], className)} aria-hidden />
}
