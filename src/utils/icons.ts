import { Globe, Laptop, Mail, Network, Server, type LucideIcon } from 'lucide-react'
import type { AssetType } from '../types'

export const ASSET_ICON: Record<AssetType, LucideIcon> = {
  Website: Globe,
  'Web Application': Laptop,
  API: Network,
  Server: Server,
  'Mail Server': Mail,
}
