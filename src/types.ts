export type Status = 'Submitted' | 'In Review' | 'In Progress' | 'Fixed';

export interface Comment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface Report {
  id: string;
  title: string;
  description: string;
  category: string;
  photo?: string; // Base64 string
  location: {
    lat: number;
    lng: number;
    address?: string;
  };
  contact?: string;
  status: Status;
  upvotes: number;
  comments: Comment[];
  createdAt: string;
}

export const CATEGORIES = [
  "Broken roads",
  "Garbage piles",
  "Street light not working",
  "Water leakage",
  "Drainage blockage",
  "Dangerous construction",
  "Other"
];

export const STATUS_COLORS = {
  'Submitted': 'bg-red-500',
  'In Review': 'bg-yellow-500',
  'In Progress': 'bg-blue-500',
  'Fixed': 'bg-green-500'
};
