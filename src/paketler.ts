import type { Rol } from './tur';

/**
 * Mesleğe göre hazır izleme listeleri. Adlar CVE kayıtlarındaki yazılışa göre seçildi: "Microsoft Windows" yazılır ki "… for Windows"
 * adlı alakasız ürünler gelmesin. Yalın "Linux" bilerek yok; çekirdek iki haftada yüzlerce kayıt alır ve kalanı görünmez kılar.
 */
export type PaketId = 'java' | 'web' | 'python' | 'dotnet' | 'windows' | 'linux' | 'sanal' | 'ag' | 'masaustu';
export const PAKETLER: { id: PaketId; roller: Rol[]; urunler: string[] }[] = [
  { id: 'java', roller: ['yazilim', 'kutuphane'], urunler: ['Java SE', 'OpenJDK', 'Spring', 'Apache Tomcat', 'Apache Maven', 'Gradle', 'Log4j', 'IntelliJ', 'Docker Desktop'] },
  { id: 'web', roller: ['yazilim', 'kutuphane'], urunler: ['Node.js', 'React', 'Next.js', 'Angular', 'Vue.js', 'PHP Group', 'Laravel', 'Visual Studio Code', 'Docker Desktop'] },
  { id: 'python', roller: ['yazilim', 'kutuphane'], urunler: ['CPython', 'Django', 'Flask', 'Jupyter', 'PyTorch', 'PyCharm', 'Docker Desktop'] },
  { id: 'dotnet', roller: ['yazilim', 'kutuphane'], urunler: ['Microsoft .NET', 'ASP.NET', 'Microsoft Visual Studio', 'Microsoft SQL Server', 'JetBrains Rider', 'Docker Desktop'] },
  { id: 'windows', roller: ['sistem'], urunler: ['Microsoft Windows', 'Microsoft Exchange', 'Microsoft SharePoint', 'Microsoft SQL Server', 'Microsoft Office', 'VMware', 'Veeam'] },
  { id: 'linux', roller: ['sistem'], urunler: ['OpenSSH', 'OpenSSL', 'Apache HTTP Server', 'nginx', 'MySQL Server', 'PostgreSQL', 'Samba', 'Sudo', 'Docker'] },
  { id: 'sanal', roller: ['sistem'], urunler: ['VMware', 'Proxmox', 'Kubernetes', 'Docker', 'containerd', 'Nutanix', 'Veeam'] },
  { id: 'ag', roller: ['ag', 'donanim'], urunler: ['Fortinet', 'Cisco', 'Palo Alto Networks', 'Check Point', 'MikroTik', 'Juniper', 'F5 BIG-IP', 'NetScaler', 'Sophos', 'Ubiquiti'] },
  { id: 'masaustu', roller: [], urunler: ['Microsoft Windows', 'macOS', 'Google Chrome', 'Mozilla Firefox', 'Microsoft Office', 'Adobe Acrobat', '7-Zip', 'WinRAR', 'Zoom'] },
];
/** Seçilen alanın paketleri başta; hiçbiri gizlenmez. */
export const paketSirala = (rol: Rol | 'hepsi') => [...PAKETLER].sort((a, b) => Number(b.roller.includes(rol as Rol)) - Number(a.roller.includes(rol as Rol)));
