export type AttendanceStatus = 'attending' | 'declined';

export interface FilmPhoto {
  id: string;
  url: string;
  caption: string;
  variant: 'uniform' | 'classroom' | 'campus' | 'friends' | 'sunset';
}

export interface InvitationConfig {
  id: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  englishSubtitle: string;
  hostName: string;
  classNameLabel: string;
  schoolName: string;
  addressText: string;
  mapQuery: string;
  monthLabel: string;
  dayNumber: string;
  weekdayLabel: string;
  timeLabel: string;
  quote: string;
  phoneDisplay: string;
  phoneHref: string;
  callButtonLabel: string;
  polaroidImageUrl: string;
  polaroidCaption: string;
  filmPhotos: FilmPhoto[];
  themeAccent: 'plum' | 'rose' | 'lavender';
  updatedAt: string;
}

export interface InvitationSnapshot {
  hostName: string;
  classNameLabel: string;
  schoolName: string;
  addressText: string;
  monthLabel: string;
  dayNumber: string;
  weekdayLabel: string;
  timeLabel: string;
  quote: string;
  phoneDisplay: string;
  polaroidCaption: string;
  polaroidImageUrl?: string;
}

export interface RsvpEntry {
  id: string;
  guestName: string;
  message: string;
  status: AttendanceStatus;
  createdAt: string;
  updatedAt?: string;
  /** Safe hashed identifier (never raw IP) used to keep only the latest submission per IP/device */
  submitterKey?: string;
  /** Snapshot of how the invitation was customized when this person submitted */
  invitationSnapshot?: InvitationSnapshot;
}

export interface RsvpStats {
  total: number;
  attending: number;
  declined: number;
}
