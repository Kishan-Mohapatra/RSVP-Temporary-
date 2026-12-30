// Hand-written to match supabase/migrations. Regenerate from the project with
// `supabase gen types typescript` once the database exists.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Relationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

export type EventRecord = {
  id: string;
  slug: string;
  title: string;
  starts_at: string;
  ends_at: string;
  timezone: string;
  venue: string | null;
  location: string | null;
  maps_url: string | null;
  description: string | null;
  approved_schedule: Json;
  published: boolean;
  sort_order: number;
};

export type InvitationRecord = {
  id: string;
  external_id: string;
  token_hash: string;
  display_name: string;
  relationship: "friend" | "relative" | "other";
  subgroup: string | null;
  side: "bride" | "groom" | "mutual" | null;
  active: boolean;
  deadline_at: string | null;
  created_at: string;
  updated_at: string;
};

export type InvitationEventRecord = {
  invitation_id: string;
  event_id: string;
  allowed_count: number;
};

export type GuestSessionRecord = {
  id: string;
  session_hash: string;
  invitation_id: string;
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
};

export type SubmissionRecord = {
  invitation_id: string;
  name: string;
  whatsapp_e164: string | null;
  calendar_email: string | null;
  calendar_opt_in: boolean;
  arrival_date: string | null;
  departure_date: string | null;
  stay: string | null;
  version: number;
  consent_at: string | null;
  submitted_at: string;
  updated_at: string;
};

export type EventResponseRecord = {
  invitation_id: string;
  event_id: string;
  status: "accepted" | "declined";
  attendee_count: number;
  updated_at: string;
};

export type AdminUserRecord = {
  email: string;
  subject: string | null;
  role: string;
  active: boolean;
  created_at: string;
};

export type AdminAuditRecord = {
  id: number;
  actor: string | null;
  action: string;
  entity_id: string | null;
  metadata: Json;
  created_at: string;
};

export type HaldiGuestRecord = {
  id: number;
  display_name: string;
  name_key: string;
  relationship: string;
  note: string | null;
  created_at: string;
};

export type PublicRsvpHistoryRecord = {
  id: number;
  rsvp_id: number | null;
  action: "insert" | "update" | "delete";
  old_row: Record<string, unknown> | null;
  new_row: Record<string, unknown> | null;
  changed_at: string;
};
export type PublicRsvpRecord = {
  id: number;
  name: string;
  surname: string;
  stay: string | null;
  name_key: string;
  relationship: string;
  whatsapp_e164: string | null;
  attending: boolean;
  wedding_count: number;
  haldi_invited: boolean;
  haldi_attending: boolean | null;
  haldi_count: number;
  calendar_email: string | null;
  calendar_opt_in: boolean;
  arrival_date: string | null;
  departure_date: string | null;
  is_test: boolean;
  created_at: string;
  updated_at: string;
};

export type TestNumberRecord = {
  phone_e164: string;
  note: string | null;
  created_at: string;
};

type Table<Row, Insert = Partial<Row>, Rel extends Relationship[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Row>;
  Relationships: Rel;
};

export type Database = {
  public: {
    Tables: {
      events: Table<EventRecord, Partial<EventRecord>>;
      invitations: Table<
        InvitationRecord,
        Omit<InvitationRecord, "id" | "created_at" | "updated_at"> &
          Partial<Pick<InvitationRecord, "id">>
      >;
      invitation_events: Table<
        InvitationEventRecord,
        InvitationEventRecord,
        [
          {
            foreignKeyName: "invitation_events_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invitation_events_invitation_id_fkey";
            columns: ["invitation_id"];
            isOneToOne: false;
            referencedRelation: "invitations";
            referencedColumns: ["id"];
          },
        ]
      >;
      guest_sessions: Table<
        GuestSessionRecord,
        Omit<GuestSessionRecord, "id" | "created_at" | "revoked_at">,
        [
          {
            foreignKeyName: "guest_sessions_invitation_id_fkey";
            columns: ["invitation_id"];
            isOneToOne: false;
            referencedRelation: "invitations";
            referencedColumns: ["id"];
          },
        ]
      >;
      rsvp_submissions: Table<SubmissionRecord, SubmissionRecord>;
      event_responses: Table<
        EventResponseRecord,
        EventResponseRecord,
        [
          {
            foreignKeyName: "event_responses_event_fk";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
        ]
      >;
      submission_requests: Table<{
        id: string;
        invitation_id: string;
        idempotency_key: string;
        fingerprint: string;
        version: number;
        created_at: string;
      }>;
      haldi_guests: Table<
        HaldiGuestRecord,
        Omit<HaldiGuestRecord, "id" | "created_at">
      >;
      test_numbers: Table<
        TestNumberRecord,
        Omit<TestNumberRecord, "created_at">
      >;
      public_rsvps: Table<
        PublicRsvpRecord,
        Omit<PublicRsvpRecord, "id" | "created_at">
      >;
      public_rsvp_history: Table<
        PublicRsvpHistoryRecord,
        Omit<PublicRsvpHistoryRecord, "id" | "changed_at">
      >;
      admin_users: Table<AdminUserRecord, AdminUserRecord>;
      admin_audit: Table<
        AdminAuditRecord,
        Omit<AdminAuditRecord, "id" | "created_at">
      >;
    };
    Views: Record<never, never>;
    Functions: {
      rsvp_submit: {
        Args: {
          p_invitation: string;
          p_expected_version: number;
          p_idempotency_key: string;
          p_fingerprint: string;
          p_name: string;
          p_whatsapp: string | null;
          p_calendar_email: string | null;
          p_calendar_opt_in: boolean;
          p_arrival: string | null;
          p_departure: string | null;
          p_responses: Json;
        };
        Returns: { saved: boolean; version: number; replayed: boolean };
      };
    };
    Enums: {
      relationship: "friend" | "relative" | "other";
      invite_side: "bride" | "groom" | "mutual";
      response_status: "accepted" | "declined";
    };
    CompositeTypes: Record<never, never>;
  };
};
