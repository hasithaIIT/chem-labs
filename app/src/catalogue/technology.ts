/**
 * Technology stream section: Engineering Technology and Bio Systems Technology.
 * Each subject has its own lab room (see src/rooms) and its own practical list.
 *
 * The lists are provisional. Bio Systems Technology follows the practical activities in the
 * National Institute of Education syllabus; Engineering Technology is drawn from practicals in common
 * use until it is checked against the Grade 12 and Grade 13 Practical Activity Manuals.
 * Numbers are this app's own and may change when the lists are checked. See docs/ROADMAP.md.
 */
import type { Reference } from '../toolkit/briefing';

export type SubjectId = 'et' | 'bst';

export interface Subject {
  id: SubjectId;
  name: string;
  /** Room id in src/rooms/registry.ts. */
  room: string;
  roomName: string;
  blurb: string;
  /** Documents the practical list is drawn from, shown as links under the list. */
  sources: Reference[];
}

export interface TechEntry { id: string; subject: SubjectId; number: number; title: string; area: string; status: 'ready' | 'coming' }

export const SUBJECTS: Subject[] = [
  {
    id: 'et', name: 'Engineering Technology', room: 'et', roomName: 'Engineering Technology workshop',
    blurb: 'Civil, mechanical, electrical and electronic practicals in a school engineering workshop.',
    sources: [
      { title: 'Grade 12 and Grade 13 Engineering Technology Practical Activity Manuals', publisher: 'National Institute of Education, Sri Lanka', url: 'https://nie.lk/showom3', note: 'The official manuals, listed on the National Institute of Education resources page. This list is being checked against them.' },
      { title: 'Mr Tech Practical Center', publisher: 'Mr Tech', url: 'https://practicals.mrtech.lk/', note: 'Practicals in common use: sand tests, transistor terminals, the lathe.' },
      { title: 'Advanced Level Engineering Technology practical videos', publisher: 'StudentLanka', url: 'https://studentlanka.com/2019/01/03/a-l-engineering-technology-et-download-practical-videos/', note: 'Pipe bending and half-wave rectification practicals.' },
      { title: 'Short course in introduction to workshop practice', publisher: 'Open University of Sri Lanka, via StudySriLanka', url: 'https://www.studysrilanka.org/short-course-in-introduction-to-workshop-practice-ousl-2023/', note: 'Workshop skills for Engineering Technology students: lathe, fitting, welding, sheet metal, wiring and soldering.' },
    ],
  },
  {
    id: 'bst', name: 'Bio Systems Technology', room: 'bst', roomName: 'Bio Systems Technology lab',
    blurb: 'Soil, water, plants, food, farm machinery and automation, indoors and in the field.',
    sources: [
      { title: 'Bio Systems Technology syllabus, Grades 12 and 13', publisher: 'National Institute of Education, Sri Lanka', url: 'https://nie.lk/pdffiles/tg/eALSyl%20BST.pdf', note: 'The practical list follows the practical activities in this syllabus.' },
      { title: 'Biosystems Technology Practical Activity Manual', publisher: 'National Institute of Education, Sri Lanka', url: 'https://nie.lk/showom3', note: 'Listed on the National Institute of Education resources page. This list is being checked against it.' },
    ],
  },
];

const ET_RAW: [string, string][] = [
  ['Testing the bulking of a sand sample', 'Civil technology'],
  ['Finding the silt percentage of a sand sample', 'Civil technology'],
  ['Finding the terminals of a transistor', 'Electrical and electronic technology'],
  ['Building a bell switch circuit', 'Electrical and electronic technology'],
  ['Checking half-wave rectification with an oscilloscope', 'Electrical and electronic technology'],
  ['Wiring a domestic lighting and socket circuit', 'Electrical and electronic technology'],
  ['Soldering and desoldering electronic components', 'Electrical and electronic technology'],
  ['Turning a workpiece on the centre lathe', 'Mechanical and production technology'],
  ['Mechanical fitting: marking out, filing and sawing', 'Mechanical and production technology'],
  ['Joining steel plates by arc welding', 'Mechanical and production technology'],
  ['Joining steel plates by gas welding', 'Mechanical and production technology'],
  ['Making a sheet metal tray', 'Mechanical and production technology'],
  ['Bending a polyvinyl chloride pipe', 'Mechanical and production technology'],
  ['Operating pneumatic actuators and cylinders', 'Mechanical and production technology'],
];

const BST_RAW: [string, string][] = [
  ['Finding soil texture, structure, colour and consistency', 'Soil'],
  ['Measuring bulk density, true density and porosity of soil', 'Soil'],
  ['Measuring soil pH and electrical conductivity', 'Soil'],
  ['Identifying soil macro-organisms', 'Soil'],
  ['Chain, compass and plane table surveying', 'Surveying and levelling'],
  ['Levelling by the height of instrument method and drawing contours', 'Surveying and levelling'],
  ['Finding a location with a hand-held Global Positioning System receiver', 'Surveying and levelling'],
  ['Building a model rainwater harvesting structure', 'Water'],
  ['Testing the physical, chemical and biological quality of water', 'Water'],
  ['Propagating plants by layering, budding and grafting', 'Plant production'],
  ['Micro-propagation of plants', 'Plant production'],
  ['Preparing and sterilising nursery media', 'Plant production'],
  ['Building an incubator from local materials', 'Animal and aquatic production'],
  ['Preparing larval feed and maintaining a fish tank', 'Animal and aquatic production'],
  ['Preserving food by different methods', 'Food science'],
  ['Sensory evaluation of a food product', 'Food science'],
  ['Finding the maturity index of a crop and reducing post-harvest loss', 'Food science'],
  ['Building a circulating hydroponic system', 'Controlled environment agriculture'],
  ['Installing and maintaining a centrifugal pump', 'Farm machinery and irrigation'],
  ['Assembling and calibrating a knapsack sprayer', 'Farm machinery and irrigation'],
  ['Installing a drip or simple sprinkler irrigation system', 'Farm machinery and irrigation'],
  ['Finding the moisture content of air-dried timber', 'Timber'],
  ['Extracting virgin coconut oil', 'Plantation crops'],
  ['Measuring voltage, current and resistance on a breadboard circuit', 'Electronics and automation'],
  ['Building an automated system with an Arduino board', 'Electronics and automation'],
  ['Finding the composition of solid waste and producing biogas', 'Environment'],
];

/** Technology practicals with a data pack and runtime in src/labs. */
const READY = new Set(['et03']);

const build = (subject: SubjectId, raw: [string, string][]): TechEntry[] =>
  raw.map(([title, area], i) => {
    const id = subject + String(i + 1).padStart(2, '0');
    return { id, subject, number: i + 1, title, area, status: READY.has(id) ? 'ready' : 'coming' };
  });

export const TECH: TechEntry[] = [...build('et', ET_RAW), ...build('bst', BST_RAW)];

export const areasFor = (s: SubjectId) => [...new Set(TECH.filter((e) => e.subject === s).map((e) => e.area))];
export const subjectById = (id: string) => SUBJECTS.find((s) => s.id === id);
