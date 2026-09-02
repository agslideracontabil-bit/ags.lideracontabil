import type { SVGProps } from 'react'

function Svg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    />
  )
}

export function IconDashboard(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="2.5" width="5.5" height="5.5" rx="1" />
      <rect x="10" y="2.5" width="5.5" height="5.5" rx="1" />
      <rect x="2.5" y="10" width="5.5" height="5.5" rx="1" />
      <rect x="10" y="10" width="5.5" height="5.5" rx="1" />
    </Svg>
  )
}

export function IconTasks(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="2.5" width="13" height="13" rx="1.5" />
      <path d="M5.5 9l2 2 4.5-4.5" />
    </Svg>
  )
}

export function IconClients(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <circle cx="6.5" cy="6" r="2.3" />
      <circle cx="12.2" cy="7" r="1.8" />
      <path d="M2.3 15c.4-2.6 2.1-4 4.2-4s3.8 1.4 4.2 4" />
      <path d="M11.3 11.3c1.7.2 3 1.5 3.3 3.7" />
    </Svg>
  )
}

export function IconObligations(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <rect x="2.5" y="3" width="13" height="12" rx="1.5" />
      <path d="M2.5 6.5h13" />
      <path d="M6 2v3M12 2v3" />
      <path d="M9 9.5v2.3M9 13.2v.1" />
    </Svg>
  )
}

export function IconApprovals(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M9 2.3l5.5 2v4.2c0 3.4-2.3 5.9-5.5 7-3.2-1.1-5.5-3.6-5.5-7V4.3z" />
      <path d="M6.2 9l1.9 1.9L11.9 7" />
    </Svg>
  )
}

export function IconTemplates(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <rect x="3" y="2.5" width="12" height="13" rx="1.5" />
      <path d="M5.8 6h6.4M5.8 9h6.4M5.8 12h4" />
    </Svg>
  )
}

export function IconUsers(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <circle cx="9" cy="6" r="2.8" />
      <path d="M3.2 15.2c.5-3.1 2.6-4.8 5.8-4.8s5.3 1.7 5.8 4.8" />
    </Svg>
  )
}

export function IconBell(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M5 7.2a4 4 0 018 0c0 3.6 1 4.6 1 4.6H4s1-1 1-4.6z" />
      <path d="M7.6 14a1.5 1.5 0 002.8 0" />
    </Svg>
  )
}

export function IconChevronLeft(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props} width="14" height="14" viewBox="0 0 14 14">
      <path d="M8.5 3.5L5 7l3.5 3.5" />
    </Svg>
  )
}

export function IconChevronRight(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props} width="14" height="14" viewBox="0 0 14 14">
      <path d="M5.5 3.5L9 7l-3.5 3.5" />
    </Svg>
  )
}

export function IconLogout(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M7 15.5H4a1 1 0 01-1-1v-11a1 1 0 011-1h3" />
      <path d="M12 12.3l3.3-3.3L12 5.7" />
      <path d="M15.1 9H6.8" />
    </Svg>
  )
}

export function IconMenu(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M2.5 5h13M2.5 9h13M2.5 13h13" />
    </Svg>
  )
}

export function IconClose(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M4.5 4.5l9 9M13.5 4.5l-9 9" />
    </Svg>
  )
}
