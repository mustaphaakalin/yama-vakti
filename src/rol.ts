import type { Kayit, Rol } from './tur';

/** Ürün ve satıcı adından role. Kelime sınırıyla aranır; "ios" "axios" içinde bulunmaz. */
const SOZLUK: Record<Rol, string[]> = {
  sistem: [
    'windows', 'microsoft', 'exchange', 'sharepoint', 'active directory', 'linux', 'kernel', 'ubuntu', 'debian', 'red hat', 'suse', 'pardus', 'vmware', 'vcenter', 'esxi',
    'hyper-v', 'proxmox', 'citrix', 'docker', 'kubernetes', 'openshift', 'postgresql', 'mysql', 'mariadb', 'mongodb', 'redis', 'oracle', 'apache', 'nginx', 'iis', 'tomcat',
    'openssh', 'openssl', 'sudo', 'systemd', 'samba', 'veeam', 'backup', 'papercut', 'cups', 'zabbix', 'glpi', 'ivanti', 'n-able', 'connectwise', 'screenconnect', 'solarwinds',
    'trellix', 'crowdstrike', 'sophos', 'symantec', 'macos', 'zimbra', 'roundcube', 'exim', 'postfix', 'elasticsearch', 'splunk', 'grafana', 'teamviewer', 'ibm', 'sap', 'server',
  ],
  yazilim: [
    'npm', 'pypi', 'maven', 'nuget', 'packagist', 'rubygems', 'crates.io', 'node.js', 'nodejs', 'php', 'python', 'java', 'openjdk', 'spring', 'django', 'flask', 'laravel',
    'symfony', 'rails', 'react', 'next.js', 'vue', 'angular', 'express', 'typescript', 'javascript', '.net', 'asp.net', 'golang', 'rust', 'gitlab', 'github', 'gitea', 'jenkins',
    'teamcity', 'wordpress', 'plugin', 'drupal', 'joomla', 'magento', 'sdk', 'library', 'framework', 'api', 'ffmpeg', 'langchain', 'log4j', 'struts', 'cms', 'xwiki', 'jira', 'confluence', 'js-yaml', 'mojolicious', 'meteor', 'websockets', 'ws', 'movable type', 'etherpad', 'cpan', 'perl', 'ruby', 'cli', 'langflow', 'ollama', 'llm', 'mcp', 'ai',
  ],
  ag: [
    'cisco', 'fortinet', 'fortios', 'fortigate', 'fortiweb', 'palo alto', 'pan-os', 'juniper', 'junos', 'check point', 'sonicwall', 'watchguard', 'netscaler', 'f5', 'big-ip',
    'mikrotik', 'routeros', 'draytek', 'zyxel', 'ubiquiti', 'unifi', 'aruba', 'arista', 'huawei', 'tp-link', 'd-link', 'netgear', 'asus', 'tenda', 'totolink', 'ruijie', 'router',
    'switch', 'firewall', 'vpn', 'gateway', 'access point', 'wi-fi', 'wireless', 'haproxy', 'wireshark', 'dns', 'bind', 'sd-wan', 'load balancer', 'proxy', 'snmp', 'pexip', 'ruckus', 'trendnet', 'mercury', 'linksys', 'wavlink', 'h3c', 'four-faith', 'edimax', 'caddy', 'traefik', 'envoy',
  ],
  donanim: [
    'firmware', 'bios', 'uefi', 'bmc', 'ipmi', 'idrac', 'ilo', 'supermicro', 'ami', 'intel', 'amd', 'qualcomm', 'mediatek', 'nvidia', 'arm', 'broadcom', 'samsung mobile', 'chipset', 'processor',
    'siemens', 'schneider', 'rockwell', 'abb', 'mitsubishi electric', 'omron', 'delta electronics', 'moxa', 'advantech', 'honeywell', 'carel', 'plc', 'scada', 'hmi', 'simatic', 'modbus',
    'camera', 'hikvision', 'dahua', 'axis', 'dvr', 'nvr', 'printer', 'iot', 'bluetooth', 'usb', 'charger', 'inverter', 'nas', 'qnap', 'synology', 'zenon', 'copa-data', 'dlms', 'mbusd', 'fast-dds',
  ],
};
const kacis = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const DESEN = Object.fromEntries(
  Object.entries(SOZLUK).map(([r, l]) => [r, new RegExp(`(?<![\\p{L}\\d])(?:${l.map(kacis).join('|')})(?![\\p{L}\\d])`, 'iu')]),
) as Record<Rol, RegExp>;

/** Boş dönerse kayıt sınıflanamamıştır; uygulama onu her rolde gösterir, gizlemez. */
export function rolBul(k: Pick<Kayit, 'urunler' | 'baslik' | 'bildirimler' | 'paketler'>): Rol[] {
  const ara = (yazi: string) => (Object.keys(DESEN) as Rol[]).filter((r) => DESEN[r].test(yazi));
  const s = new Set<Rol>(ara(k.urunler.map((u) => `${u.satici} ${u.urun}`).join(' \n ')));
  // Başlıktaki "REST API", "server" gibi sözler yanıltır; ancak ürün adı bir şey söylemiyorsa bakılır.
  if (!s.size && !k.urunler.length) for (const r of ara(k.baslik)) s.add(r);
  if (k.paketler.length) s.add('yazilim');
  if (k.bildirimler.some((b) => b.kaynak === 'ics')) s.add('donanim');
  return [...s];
}
