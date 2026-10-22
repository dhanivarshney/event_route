export interface DemoLocation {
  id: string;
  name: string;
  shortLabel: string;
  category: 'College Campus' | 'Metro Station' | 'Transit Hub' | 'Hostel Cluster';
  latitude: number;
  longitude: number;
  city: string;
  description: string;
}

export const DEMO_LOCATIONS: DemoLocation[] = [
  {
    id: 'loc-rkgit',
    name: 'Raj Kumar Goel Institute of Technology (RKGIT)',
    shortLabel: 'RKGIT Ghaziabad',
    category: 'College Campus',
    latitude: 28.718,
    longitude: 77.4475,
    city: 'Ghaziabad',
    description: 'Delhi-Meerut Road, 5th KM Stone, Ghaziabad'
  },
  {
    id: 'loc-akgec',
    name: 'AKGEC Campus, Ghaziabad',
    shortLabel: 'AKGEC Ghaziabad',
    category: 'College Campus',
    latitude: 28.6756,
    longitude: 77.5028,
    city: 'Ghaziabad',
    description: 'NH-09 / Delhi-Meerut Expressway Junction'
  },
  {
    id: 'loc-kiet',
    name: 'KIET Campus, Muradnagar',
    shortLabel: 'KIET Muradnagar',
    category: 'College Campus',
    latitude: 28.7532,
    longitude: 77.4975,
    city: 'Ghaziabad',
    description: 'Delhi-Meerut Road, Muradnagar'
  },
  {
    id: 'loc-abes',
    name: 'ABES Engineering College, Lal Kuan',
    shortLabel: 'ABES EC Ghaziabad',
    category: 'College Campus',
    latitude: 28.6366,
    longitude: 77.4474,
    city: 'Ghaziabad',
    description: 'Lal Kuan, NH-09'
  },
  {
    id: 'loc-noida-sec62',
    name: 'Noida Electronic City Metro Station',
    shortLabel: 'Noida Sec 62 Metro',
    category: 'Metro Station',
    latitude: 28.628,
    longitude: 77.3739,
    city: 'Noida',
    description: 'Blue Line Terminal, connecting Noida and East Delhi'
  },
  {
    id: 'loc-botanical-garden',
    name: 'Botanical Garden Metro Interchange',
    shortLabel: 'Botanical Garden Metro',
    category: 'Metro Station',
    latitude: 28.5644,
    longitude: 77.3343,
    city: 'Noida',
    description: 'Blue & Magenta Line Interchange'
  },
  {
    id: 'loc-anand-vihar',
    name: 'Anand Vihar ISBT & Railway Station',
    shortLabel: 'Anand Vihar ISBT',
    category: 'Transit Hub',
    latitude: 28.6469,
    longitude: 77.3164,
    city: 'Delhi',
    description: 'Major transit hub between Delhi and Ghaziabad'
  },
  {
    id: 'loc-iit-delhi',
    name: 'IIT Delhi Campus, Hauz Khas',
    shortLabel: 'IIT Delhi',
    category: 'College Campus',
    latitude: 28.545,
    longitude: 77.1926,
    city: 'Delhi',
    description: 'Hauz Khas, South Delhi'
  },
  {
    id: 'loc-dtu',
    name: 'Delhi Technological University (DTU)',
    shortLabel: 'DTU Bawana',
    category: 'College Campus',
    latitude: 28.7501,
    longitude: 77.1177,
    city: 'Delhi',
    description: 'Shahbad Daulatpur, North Delhi'
  },
  {
    id: 'loc-pari-chowk',
    name: 'Pari Chowk, Greater Noida',
    shortLabel: 'Pari Chowk Gr. Noida',
    category: 'Transit Hub',
    latitude: 28.468,
    longitude: 77.5134,
    city: 'Greater Noida',
    description: 'Aqua Line Metro station & expressway entry point'
  },
  {
    id: 'loc-kashmere-gate',
    name: 'Kashmere Gate Metro Interchange',
    shortLabel: 'Kashmere Gate Hub',
    category: 'Transit Hub',
    latitude: 28.6675,
    longitude: 77.2285,
    city: 'Delhi',
    description: 'Red, Yellow, and Violet Line interchange'
  },
  {
    id: 'loc-chennai-iitm',
    name: 'IIT Madras Campus (Guindy / Taramani)',
    shortLabel: 'IIT Madras',
    category: 'College Campus',
    latitude: 12.9915,
    longitude: 80.2337,
    city: 'Chennai',
    description: 'IIT Madras Research Park & Campus'
  },
  {
    id: 'loc-bengaluru-iisc',
    name: 'Indian Institute of Science (IISc)',
    shortLabel: 'IISc Bengaluru',
    category: 'College Campus',
    latitude: 13.0219,
    longitude: 77.5671,
    city: 'Bengaluru',
    description: 'CV Raman Rd, Malleshwaram, Bengaluru'
  },
  {
    id: 'loc-pune-coep',
    name: 'COEP Tech University (Shivajinagar)',
    shortLabel: 'COEP Pune',
    category: 'College Campus',
    latitude: 18.5293,
    longitude: 73.8565,
    city: 'Pune',
    description: 'Shivajinagar, Pune'
  },
  {
    id: 'loc-mumbai-iitb',
    name: 'IIT Bombay Campus (Powai)',
    shortLabel: 'IIT Bombay',
    category: 'College Campus',
    latitude: 19.1334,
    longitude: 72.9133,
    city: 'Mumbai',
    description: 'Powai, Mumbai'
  }
];

export const DEFAULT_USER_LOCATION = DEMO_LOCATIONS[0]; // AKGEC default
