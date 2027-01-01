import { ROLLER, type Kayit, type Rol } from './tur';

/** Ürün ve satıcı adından role. Kelime sınırıyla aranır; "ios" "axios" içinde bulunmaz. */
const SOZLUK: Record<Exclude<Rol, 'kutuphane'>, string[]> = {
  sistem: [
    'windows', 'microsoft', 'exchange', 'sharepoint', 'active directory', 'linux', 'kernel', 'ubuntu', 'debian', 'red hat', 'suse', 'pardus', 'vmware', 'vcenter', 'esxi',
    'hyper-v', 'proxmox', 'citrix', 'docker', 'kubernetes', 'openshift', 'postgresql', 'mysql', 'mariadb', 'mongodb', 'redis', 'oracle', 'apache', 'nginx', 'iis', 'tomcat',
    'openssh', 'openssl', 'sudo', 'systemd', 'samba', 'veeam', 'backup', 'papercut', 'cups', 'zabbix', 'glpi', 'ivanti', 'n-able', 'connectwise', 'screenconnect', 'solarwinds',
    'trellix', 'crowdstrike', 'sophos', 'symantec', 'macos', 'zimbra', 'roundcube', 'exim', 'postfix', 'elasticsearch', 'splunk', 'grafana', 'teamviewer', 'ibm', 'sap', 'sql server', 'infra server', 'mail server', 'ftp server', 'dhcp server', 'octopus', 'uniflow', 'filemaker',
    'chrome', 'chromium', 'firefox', 'mozilla', 'thunderbird', 'safari', 'edge', 'ipados', 'watchos', 'tvos', 'apple', 'android', 'acrobat', 'adobe reader', 'office', 'outlook', 'sqlite', 'arangodb', 'couchdb', 'cassandra', 'clickhouse', 'neo4j', 'influxdb', 'cockroachdb', 'valkey', 'memcached', 'rabbitmq', 'kafka', 'minio', 'lxd', 'incus', 'canonical', 'containerd', 'podman', 'kata-containers', 'runc', 'argo-cd', 'argo-workflows', 'argocd', 'helm', 'rancher', 'istio', 'harbor', 'portainer', 'easypanel', 'coolify', 'terraform', 'hashicorp', 'vault', 'consul', 'nomad', 'ansible', 'puppet', 'saltstack', 'keycloak', 'freeipa', '389-ds', 'openldap', 'ldap', 'lemonldap-ng-portal', 'authentik', 'authelia', 'okta', 'trend micro', 'apex one', 'tenable', 'nessus', 'rapid7', 'velociraptor', 'qualys', 'eset', 'kaspersky', 'bitdefender', 'mcafee', 'avast', 'avg', 'norton', 'malwarebytes', 'carbon black', 'wazuh', 'elastic', 'kibana', 'logstash', 'signoz', 'prometheus', 'nagios', 'icinga', 'librenms', 'snipe-it', 'osticket', 'servicenow', 'manageengine', 'zoho', 'n-central', 'kaseya', 'acronis', 'veritas', 'commvault', 'rubrik', 'cohesity', 'arcserve', 'hitachi', 'netapp', 'emc', 'dell', 'openmanage', 'hewlett packard enterprise', 'hpe', 'lenovo', 'fujitsu', 'nutanix', 'xen', 'qemu', 'kvm', 'libvirt', 'virtualbox', 'parallels', 'anydesk', 'rustdesk', 'remote desktop', 'putty', 'winscp', 'filezilla', '7-zip', 'winrar', 'curl', 'libcurl', 'wget', 'rsync', 'git for windows', 'bash', 'glibc', 'busybox', 'util-linux', 'cpanel', 'whm', 'plesk', 'directadmin', 'webmin', 'virtualmin', 'cyberpanel', 'ispconfig', 'rconfig', 'domino', 'bigfix', 'hcl', 'micro focus', 'opentext', 'progress', 'moveit', 'goanywhere', 'crushftp', 'serv-u', 'sangoma', 'freepbx', 'asterisk', 'mitel', 'micollab', 'avaya', '3cx', 'zoom', 'webex', 'mirth connect', 'identity', 'netlogon', 'kerberos', 'liman', 'havelsan', 'ibm i', 'aix', 'solaris', 'freebsd', 'openbsd', 'netbsd', 'illumos', 'anacron', 'cdrkit', 'onlyoffice', 'bravura', 'mikopbx', 'tanium', 'mattermost', 'openstack', 'tera term', 'ttssh2', 'cyberelements', 'rsa authentication manager', 'libreoffice', 'foxit', 'photoshop', 'veracrypt', 'musl', 'needrestart', 'docusnap', 'nmis', 'lpar2rrd', 'rocket terminal', 'infoscale', 'gnome', 'kde', 'systems manager', 'dovecot', 'sendmail', 'open-xchange', 'nextcloud', 'owncloud', 'seafile',
  ],
  yazilim: [
    'npm', 'pypi', 'maven', 'nuget', 'packagist', 'rubygems', 'crates.io', 'node.js', 'nodejs', 'php', 'python', 'java', 'openjdk', 'spring', 'django', 'flask', 'laravel',
    'symfony', 'rails', 'react', 'next.js', 'vue', 'angular', 'express', 'typescript', 'javascript', '.net', 'asp.net', 'golang', 'rust', 'gitlab', 'github', 'gitea', 'jenkins',
    'teamcity', 'wordpress', 'plugin', 'drupal', 'joomla', 'magento', 'sdk', 'library', 'framework', 'api', 'ffmpeg', 'langchain', 'log4j', 'struts', 'cms', 'xwiki', 'jira', 'confluence', 'js-yaml', 'mojolicious', 'meteor', 'websockets', 'ws', 'movable type', 'etherpad', 'cpan', 'perl', 'ruby', 'cli', 'langflow', 'ollama', 'llm', 'mcp', 'ai',
    'catdv', 'revive adserver', 'forgejo', 'pretix', 'posit', 'mediacms', 'invoiceninja', 'invoice ninja', 'experience manager', 'angularjs', 'nltk', 'keras', 'pytorch', 'tensorflow', 'transformers', 'vllm', 'hugging face', 'huggingface', 'open-webui', 'comfyui', 'jupyter', 'jupyterlab', 'notebook', 'mlflow', 'ray', 'airflow', 'n8n', 'flowise', 'dify', 'langgraph', 'llama', 'llama.cpp', 'chatgpt', 'openai', 'claude', 'agent', 'puma', 'sinatra', 'rack', 'composer', 'yii', 'yii2', 'codeigniter', 'cakephp', 'nestjs', 'nuxt', 'svelte', 'webpack', 'vite', 'babel', 'eslint', 'electron', 'deno', 'bun', 'vert.x', 'quarkus', 'micronaut', 'hibernate', 'jackson', 'netty', 'jetty', 'graphviz', 'imagemagick', 'libxml2', 'libtiff', 'libpng', 'qt', 'sdl', 'opencv', 'gstreamer', 'vlc', 'zlib', 'protobuf', 'grpc', 'graphql', 'grav', 'typo3', 'strapi', 'directus', 'ghost', 'moodle', 'prestashop', 'opencart', 'woocommerce', 'shopify', 'elementor', 'gutenberg', 'contact form', 'gallery', 'slider', 'booking', 'theme', 'template', 'editor', 'wysiwyg', 'forum', 'blog', 'e-commerce', 'ecommerce', 'bitbucket', 'visual studio', 'vs code', 'eclipse', 'intellij', 'jetbrains', 'sonarqube', 'nexus', 'artifactory', 'template-toolkit', 'redcap', 'odoo', 'erpnext', 'frappe', 'dolibarr', 'openemr', 'phpmyadmin', 'crm', 'erp', 'lms', 'parser', 'pdf', 'magic', 'appsmith', 'tooljet', 'budibase', 'nocodb', 'directus', 'plane',
  ],
  ag: [
    'cisco', 'fortinet', 'fortios', 'fortigate', 'fortiweb', 'palo alto', 'pan-os', 'juniper', 'junos', 'check point', 'sonicwall', 'watchguard', 'netscaler', 'f5', 'big-ip',
    'mikrotik', 'routeros', 'draytek', 'zyxel', 'ubiquiti', 'unifi', 'aruba', 'arista', 'huawei', 'tp-link', 'd-link', 'netgear', 'asus', 'tenda', 'totolink', 'ruijie', 'router',
    'network switch', 'ethernet switch', 'networking-generic-switch', 'firewall', 'vpn', 'security gateway', 'application gateway', 'secure gateway', 'iot gateway', 'wireless gateway', 'access point', 'wi-fi', 'wireless', 'haproxy', 'wireshark', 'dns', 'bind', 'sd-wan', 'load balancer', 'proxy', 'snmp', 'pexip', 'ruckus', 'trendnet', 'mercury', 'linksys', 'wavlink', 'h3c', 'four-faith', 'edimax', 'caddy', 'traefik', 'envoy',
    'zte', 'robustel', 'teltonika', 'cradlepoint', 'peplink', 'sierra wireless', 'digi', 'lantronix', 'netmaker', 'wireguard', 'wgdashboard', 'openvpn', 'strongswan', 'libreswan', 'ipsec', 'tailscale', 'zerotier', 'headscale', 'pfsense', 'opnsense', 'vyos', 'openwrt', 'dd-wrt', 'cumulus', 'sonic', 'extreme networks', 'brocade', 'alcatel', 'nokia', 'ericsson', 'fiberhome', 'comfast', 'cudy', 'gl.inet', 'netis', 'tenda', 'dlink', 'utt', 'wavlink', 'feixun', 'iptime', 'buffalo', 'elecom', 'netcore', 'reyee', 'barracuda', 'forcepoint', 'zscaler', 'sophos firewall', 'cloudflare', 'akamai', 'a10', 'kemp', 'radware', 'infoblox', 'bluecat', 'powerdns', 'unbound', 'dnsmasq', 'pi-hole', 'coredns', 'knot', 'frrouting', 'quagga', 'bgp', 'flowmon', 'nfdump', 'netflow', 'tcpdump', 'nmap', 'suricata', 'snort', 'zeek', 'squid', 'varnish', 'proxygen', 'waf', 'waap', 'inhand', 'mitrastar', 'iwd', 'solace', 'hostapd', 'wpa_supplicant', 'yealink', 'completepbx', 'oai-cn5g', 'osmocom', 'gatemanager', 'hcxdumptool', 'open5gs', 'free5gc', 'srsran', '5g', 'lte', 'volte', 'sip', 'kamailio', 'opensips', 'freeswitch', 'rtsp', 'mqtt', 'mosquitto', 'emqx', 'netguardian832-g5', 'modem', 'cpe', 'olt', 'onu', 'ont', 'stellar cyber', 'omada', 'deco', 'wlan', 'dpdk', 'ovs', 'open vswitch', 'calico', 'cilium',
  ],
  donanim: [
    'firmware', 'bios', 'uefi', 'bmc', 'ipmi', 'idrac', 'ilo', 'supermicro', 'ami', 'intel', 'amd', 'qualcomm', 'mediatek', 'nvidia', 'arm', 'broadcom', 'samsung mobile', 'chipset', 'processor',
    'siemens', 'schneider', 'rockwell', 'abb', 'mitsubishi electric', 'omron', 'delta electronics', 'moxa', 'advantech', 'honeywell', 'carel', 'plc', 'scada', 'hmi', 'simatic', 'modbus',
    'camera', 'hikvision', 'dahua', 'axis communications', 'axis os', 'axis camera', 'dvr', 'nvr', 'printer', 'iot', 'bluetooth', 'usb', 'charger', 'inverter', 'nas', 'qnap', 'synology', 'zenon', 'copa-data', 'dlms', 'mbusd', 'fast-dds',
    'smart meter', 'telefon', 'zkteco', 'yamaha', 'danfoss', 'tektronix', 'unisoc', 'sinocare', 'coros', 'aula', 'zephyr', 'freertos', 'rtos', 'rt-thread', 'threadx', 'nuttx', 'contiki', 'riot-os', 'esp-idf', 'espressif', 'arduino', 'raspberry pi', 'stm32', 'stmicroelectronics', 'nordic semiconductor', 'silicon labs', 'texas instruments', 'nxp', 'renesas', 'microchip', 'infineon', 'realtek', 'marvell', 'cryptolib', 'samsung', 'imagination', 'mali', 'adreno', 'gpu', 'tpm', 'secure boot', 'bootloader', 'u-boot', 'grub', 'coreboot', 'insyde', 'phoenix technologies', 'american megatrends', 'hp', 'epson', 'canon', 'brother', 'xerox', 'ricoh', 'lexmark', 'kyocera', 'konica', 'fujifilm', 'keyence', 'fanuc', 'yokogawa', 'emerson', 'ge vernova', 'hitachi energy', 'phoenix contact', 'wago', 'beckhoff', 'codesys', 'weintek', 'icp das', 'icp das co.', 'red lion', 'inductive automation', 'ignition', 'aveva', 'wonderware', 'dlt645', 'bacnet', 'opc ua', 'knx', 'zigbee', 'z-wave', 'home assistant', 'hikcentral', 'reolink', 'tapo', 'uniview', 'vivotek', 'amcrest', 'foscam', 'wyze', 'ring', 'doorbell', 'smart lock', 'thermostat', 'drone', 'dji', 'robot', 'vehicle', 'automotive', 'tesla', 'ev charging', 'ocpp', 'medical device', 'philips', 'medtronic', 'baxter', 'becton dickinson', 'dicom', 'pacs', 'ups', 'apc', 'eaton', 'vertiv', 'kvm switch', 'smart tv', 'lg electronics', 'xiaomi', 'elevator', 'solar', 'growatt', 'sungrow', 'solis', 'totem',
  ],
};
const kacis = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const DESEN = Object.fromEntries(
  Object.entries(SOZLUK).map(([r, l]) => [r, new RegExp(`(?<![\\p{L}\\d])(?:${l.map(kacis).join('|')})(?![\\p{L}\\d])`, 'iu')]),
) as Record<Exclude<Rol, 'kutuphane'>, RegExp>;

/** Yalnızca belirli türde ürün için CVE veren kurumlar. Puanın kaynağında adları yazar. */
const EKLENTI = /^(patchstack|wordfence|wpscan|cpansec|joomla|drupal\.org)/i;
const KURUM: [RegExp, Rol][] = [
  [/^(github|github_m|snyk|huntr|@huntr_ai|psf|eclipse|go|mautic|openjs)/i, 'yazilim'],
  [/^(icscert|siemens|schneider|rockwell|abb|moxa|omron|mitsubishi|bosch|certvde|cert-vde|honeywell)/i, 'donanim'],
];
/** Ürün adı tanınmıyorsa başlık ve açıklamadaki belirgin sözler. İlk uyan geçerlidir; donanım ve ağ, yazılımdan önce gelir. */
const IZ: [RegExp, Rol][] = [
  [/\bfirmware\b|\bPLC\b|\bSCADA\b|\bIP camera\b|\bembedded (?:device|web server)\b|\bbaseboard\b/i, 'donanim'],
  [/\b(?:wireless |wi-?fi |cellular |industrial )?(?<!\b(?:api|react|vue|app|request|llm|model|next|angular)[ -])router\b(?! (?:component|module|function|handler))|\baccess point\b|\bfirewall\b|\bVPN (?:server|client|gateway)\b|\bcstecgi\.cgi\b|\bgoform\b|\bmodem\b/i, 'ag'],
  [/\bplugin\b|\btheme\b|\bshortcode\b|\bfor (?:perl|python|node(?:\.js)?|php|ruby|java|go|rust|wordpress|drupal|joomla)\b|\b(?:npm|pip|composer) package\b|\blibrary\b|\.(?:php|py|ts|tsx|js|mjs|java|go|rs|rb|cs|vue|jsp|aspx?|pl|pm|kt|swift|cpp|cc|c|h)\b/i, 'yazilim'],
];
/** Kod deposundaki düzeltmeye verilen bağlantı, açık kaynak bir projeyi gösterir. (Yalnızca depo adresi yetmez: yönlendirici açıklarının örnek kodu da GitHub'da durur.) */
const KOD = /(?:github|gitlab|codeberg|bitbucket)\.[a-z]+\/[^/]+\/[^/]+\/(?:-\/)?(?:commit|pull|merge_requests|releases|security\/advisories|compare|blob|tree)\b|metacpan\.org|pypi\.org|npmjs\.com|packagist\.org|wordpress\.org\/plugins|pkg\.go\.dev|crates\.io/i;
/** Web uygulamalarına özgü açık türleri: XSS, SQL, CSRF, yetki, dosya yükleme, SSRF. */
const WEB = new Set(['CWE-79', 'CWE-80', 'CWE-89', 'CWE-352', 'CWE-434', 'CWE-639', 'CWE-862', 'CWE-918', 'CWE-1321', 'CWE-601', 'CWE-98', 'CWE-1336', 'CWE-943', 'CWE-564', 'CWE-425']);

/** Paket depolarındaki sayfa bağlantısı, ürünün projeye eklenen bir paket olduğunu gösterir. */
const DEPO = /(?:npmjs\.com\/package|pypi\.org\/project|metacpan\.org\/|rubygems\.org\/gems|crates\.io\/crates|packagist\.org\/packages|pkg\.go\.dev\/|nuget\.org\/packages|hex\.pm\/packages|mvnrepository\.com\/artifact|central\.sonatype\.com\/artifact)/i;
const KUTUPHANE_AD = /(?<![\p{L}\d])(?:lib[a-z]{2,}\d*|openssl|boringssl|wolfssl|mbed ?tls|gnutls|log4j|netty|jackson(?:-\w+)?|zlib|expat|protobuf|grpc|hibernate|okhttp|axios|lodash|numpy|pillow|pyyaml|urllib3|aiohttp|nltk|sdk)(?![\p{L}\d])/iu;
const KUTUPHANE_DEGIL = /libre|library (?:management|system)|librenms/i;
const KUTUPHANE_BASLIK = /\b(?:npm|pip|pypi|composer|nuget|maven|cargo|gem) package\b|\bversions? .{0,60} for perl\b|\b(?:java|python|php|node(?:\.js)?|javascript|ruby|go|rust|c|c\+\+) library\b/i;
/** npm, PyPI, Maven gibi depolardan projeye eklenen bileşen mi. WordPress eklentileri kütüphane sayılmaz. */
function kutuphaneMi(k: Girdi): boolean {
  if (k.cvss?.some((c) => EKLENTI.test(c.kaynak) && !/^cpansec/i.test(c.kaynak))) return false;
  if (k.paketler.some((p) => p.eko !== 'actions') || k.cvss?.some((c) => /^cpansec/i.test(c.kaynak))) return true;
  const ad = k.urunler.map((u) => u.urun).join(' \n ');
  return (KUTUPHANE_AD.test(ad) && !KUTUPHANE_DEGIL.test(ad)) || KUTUPHANE_BASLIK.test(k.baslik) || !!k.baglantilar?.some((u) => DEPO.test(u));
}
/**
 * Önce ürün adına bakılır; o bir şey söylemiyorsa sırayla: CVE'yi veren kurum, başlık ve açıklamadaki sözler, düzeltmenin bağlantısı, açık türü.
 * Boş dönerse kayıt sınıflanamamıştır; "Tümü"nde görünür, alan listesine girmez (suz.ts, roleUyar).
 */
export function rolBul(k: Girdi): Rol[] {
  const r = alanBul(k);
  if (!kutuphaneMi(k)) return r;
  // Kütüphane, Yazılım'ın içindeki dar bir alandır: Yazılım'ı seçen kimse bir kayıt kaybetmez.
  return ROLLER.filter((x) => x === 'kutuphane' || x === 'yazilim' || r.includes(x));
}
type Girdi = Pick<Kayit, 'urunler' | 'baslik' | 'bildirimler' | 'paketler'> & Partial<Pick<Kayit, 'aciklama' | 'cvss' | 'cwe' | 'baglantilar'>>;
function alanBul(k: Girdi): Rol[] {
  const ara = (yazi: string) => (Object.keys(DESEN) as Exclude<Rol, 'kutuphane'>[]).filter((r) => DESEN[r].test(yazi));
  // Eklenti ve modül kurumlarının kaydı hep yazılımdır; "Payment Gateway" adlı bir eklenti ağ ürünü değildir.
  if (k.cvss?.some((c) => EKLENTI.test(c.kaynak))) return ['yazilim'];
  const s = new Set<Rol>(ara(k.urunler.map((u) => `${u.satici} ${u.urun}`.replace(/(enterprise linux.*?) for .*/i, '$1').replace(/\bZTE (?=NX\d)/, 'telefon ').replace(/ for (android|ios|windows|macos|linux)\b/gi, '').replace(/\bNVIDIA (?=NeMo|Dynamo|Triton|TensorRT|Megatron)/i, 'llm ')).join(' \n ')));
  if (!s.size && !k.urunler.length) for (const r of ara(k.baslik)) s.add(r);
  if (k.paketler.length) s.add('yazilim');
  if (k.bildirimler.some((b) => b.kaynak === 'ics')) s.add('donanim');
  if (s.size) return [...s];
  for (const c of k.cvss ?? []) for (const [d, r] of KURUM) if (d.test(c.kaynak)) return [r];
  // Açıklamada geçen "router" ya da "firewall" ürünün ne olduğunu göstermez; bu ikisi için yalnız başlığa bakılır.
  const yazi = `${k.baslik} \n ${(k.aciklama ?? '').slice(0, 600)}`;
  for (const [d, r] of IZ) if (d.test(r === 'yazilim' ? yazi : k.baslik)) return [r];
  if (k.baglantilar?.some((u) => KOD.test(u)) || k.cwe?.some((x) => WEB.has(x))) return ['yazilim'];
  return [];
}
