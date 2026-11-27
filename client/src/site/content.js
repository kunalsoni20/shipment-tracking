// All the text of the public website pages lives here, so it is easy to edit.

export const site = {
  name: 'ShipTrack',
  mark: 'S',
  eyebrow: 'Shipment Tracking System',
  headline: 'Every parcel, tracked from pickup to doorstep',
  tagline:
    'ShipTrack lets a logistics team create shipments, assign drivers and update status, while customers follow their parcel live with a tracking ID.',
  demoHint: 'Try the demo ID SHP-GNR7F3UB. Demo accounts for admin and driver are on the login page.',
  cta: { to: '/login', label: 'Staff login' },
  bandTitle: 'Log in as admin or driver with a demo account',
  footer: 'A shipment tracking system built with React, Node.js, MongoDB and Socket.IO.',

  nav: [
    { to: '/', label: 'Home' },
    { to: '/features', label: 'Features' },
    { to: '/how-to-use', label: 'How to use' },
    { to: '/track', label: 'Track shipment' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' },
  ],

  stats: [
    { value: '5', label: 'status steps' },
    { value: 'Live', label: 'updates, no refresh' },
    { value: '2', label: 'staff roles' },
    { value: '0', label: 'logins for customers' },
  ],

  featuresLead: 'One place for the dispatch team, the drivers and the customer to see the same shipment status.',

  features: [
    {
      title: 'Public tracking page',
      text: 'Customers enter a tracking ID and see the current status, a progress bar and the full history.',
      points: ['No account or login needed', 'A link that can be bookmarked or shared', 'Customer phone numbers are never shown'],
    },
    {
      title: 'Live status updates',
      text: 'When a driver or admin changes the status, open tracking pages update at once without a refresh.',
      points: ['Built on Socket.IO', 'A "Live" indicator shows the connection', 'The admin list refreshes live too'],
    },
    {
      title: 'Step-by-step status flow',
      text: 'Placed, Packed, Dispatched, Out for Delivery, Delivered. The server allows only the next step.',
      points: ['No skipped or repeated steps', 'Cancel is allowed only before dispatch', 'A driver must be assigned before dispatch'],
    },
    {
      title: 'Admin dashboard',
      text: 'Create shipments, assign drivers and see how many shipments are in each status.',
      points: ['Search by tracking ID or customer name', 'Filter by status', 'Paginated list'],
    },
    {
      title: 'Driver view',
      text: 'Drivers see only the shipments assigned to them and update status from their phone.',
      points: ['Add a note and location with each update', 'Mobile-friendly layout', 'Other drivers’ shipments stay hidden'],
    },
    {
      title: 'Complete history',
      text: 'Every status change is saved with the time, the person, a note and a location.',
      points: ['Timeline on the tracking page', 'Useful for delivery disputes', 'Stored with the shipment in MongoDB'],
    },
    {
      title: 'Ask the assistant',
      text: 'Ask about delays, unassigned shipments or a tracking ID in plain English. It works out of the box, with no API key.',
      points: ['"Which shipments are delayed?"', '"Which driver has the most active deliveries?"', 'Drivers only hear about their own shipments', 'Can be upgraded to an AI model by the owner'],
    },
  ],

  audienceLead:
    'For courier services, logistics companies and any business that delivers its own orders and wants customers to see where their parcel is.',

  audience: [
    { who: 'Customers', text: 'Check where a parcel is at any time with a tracking ID. No account or login is needed.' },
    { who: 'Dispatch admins', text: 'Create shipments, assign drivers and see how many shipments are in each stage.' },
    { who: 'Delivery drivers', text: 'See only your own deliveries and update the status from your phone on the road.' },
  ],

  problems: [
    { problem: 'Customers keep calling to ask where their parcel is.', answer: 'They can check the tracking page themselves, day or night.' },
    { problem: 'The office does not know the status until the driver returns.', answer: 'The driver updates it from a phone and everyone sees it at once.' },
    { problem: 'Steps get skipped or done in the wrong order.', answer: 'Only the next step is allowed: Placed, Packed, Dispatched, Out for Delivery, Delivered.' },
    { problem: 'Disputes about when something happened.', answer: 'Every change is saved with the time and the person who made it.' },
  ],

  gettingStarted: [
    'Customers: type your tracking ID in the box on the home page and click "Track". Try the demo ID SHP-GNR7F3UB.',
    'Staff: click "Staff login" at the top of this page.',
    'Click a demo button (Admin or Driver). It fills in the email and password for you.',
    'Click "Login". Admins land on the dashboard, drivers on "My deliveries".',
  ],

  guide: [
    {
      role: 'Customer',
      intro: 'You only need the tracking ID from your order.',
      steps: [
        'Open "Track shipment" from the menu, or use the box on the home page.',
        'Type the tracking ID and click "Track".',
        'See the current status, the five-step progress bar and the parcel details.',
        'Scroll down to "History" to see every update with its time.',
        'Keep the page open. It updates by itself when the status changes; the "Live" dot shows it is connected.',
      ],
    },
    {
      role: 'Dispatch admin',
      intro: 'You create shipments and get them out of the warehouse.',
      steps: [
        'After login, the dashboard shows a count for each status and the list of shipments. Search by tracking ID or customer name, or filter by status.',
        'Click "New shipment". Enter the customer name, phone, pickup address, delivery address, item and weight, then click "Create shipment". A tracking ID is generated.',
        'On the shipment page, click "Mark as Packed" when the parcel is ready.',
        'Choose a driver and click "Assign driver". A shipment cannot be dispatched without a driver.',
        'Click "Mark as Dispatched". From here the driver takes over.',
        'Use "Cancel shipment" only before dispatch; after that it is no longer available.',
      ],
    },
    {
      role: 'Delivery driver',
      intro: 'You see only the shipments assigned to you.',
      steps: [
        'After login, "My deliveries" lists your shipments with the customer, phone and address.',
        'When you leave with a parcel, click "Mark as Out for Delivery".',
        'Add a note or your location if you want; both are optional.',
        'When the parcel is handed over, click "Mark as Delivered".',
        'Shipments still marked Packed wait for the warehouse; you cannot change them yet.',
      ],
    },
    {
      role: 'Asking the assistant',
      intro: 'Admins and drivers can ask questions about shipments in plain English.',
      steps: [
        'After login, open "Assistant" from the menu. You do not need any key or extra account.',
        'Click an example question, or type your own, such as "Which shipments are delayed?" or "Where is SHP-GNR7F3UB?".',
        'Read the answer. It is based on the live data at that moment.',
        'Drivers are answered only from their own shipments. The assistant only reads data and never changes a shipment.',
      ],
    },
  ],

  steps: [
    { title: 'Create', text: 'The admin enters the customer, addresses and parcel details. A tracking ID is generated.' },
    { title: 'Assign and dispatch', text: 'The admin assigns a driver and moves the shipment through Packed and Dispatched.' },
    { title: 'Deliver', text: 'The driver marks Out for Delivery and Delivered. The customer sees each change live.' },
  ],

  stack: [
    ['Frontend', 'React, React Router, Vite'],
    ['Backend', 'Node.js, Express, REST API'],
    ['Database', 'MongoDB with Mongoose'],
    ['Real-time', 'Socket.IO'],
    ['Security', 'JWT login, bcrypt, role checks'],
    ['Assistant', 'Built-in question engine, optional Claude AI'],
    ['Testing', 'Automated API tests'],
  ],

  about: [
    'ShipTrack is a full-stack project that models the last mile of logistics: a parcel moves through fixed steps, and three different people need to see it: the dispatch admin, the driver and the customer.',
    'It was built to practise a document database, real-time communication and server-side business rules. The status flow is enforced on the server, so the rules hold no matter what the screen sends.',
    'Each shipment keeps its own history inside one MongoDB document, which makes the tracking page a single fast read.',
  ],

  developer: {
    name: 'Kunal Soni',
    role: 'Full Stack Developer (React, Node.js)',
    bio: 'Full stack developer from Vadodara who builds business web applications with React, Node.js, SQL and MongoDB. These three projects cover warehouse stock, shipment tracking and team task management. Looking for a trainee role where I can learn on real products.',
    email: 'ks6653740@gmail.com',
    github: 'https://github.com/kunalsoni20',
    linkedin: 'https://www.linkedin.com/in/kunalsoni05/',
    location: 'Vadodara, Gujarat, India',
  },
};
