
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "addresses": {
                  Row: {
                    "area_id": string | null,"area_text": string | null,"business_id": string | null,"city": string | null,"created_at": string,"created_by": string | null,"id": string,"lat": number | null,"line1": string,"line2": string | null,"lng": number | null,"member_id": string | null,"pincode": string | null,"state": string | null,"type": string,"updated_at": string,"updated_by": string | null,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: string | null,"area_text"?: string | null,"business_id"?: string | null,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"lat"?: number | null,"line1": string,"line2"?: string | null,"lng"?: number | null,"member_id"?: string | null,"pincode"?: string | null,"state"?: string | null,"type": string,"updated_at"?: string,"updated_by"?: string | null,"visibility": string
                  }
                  Update: {
                    "area_id"?: string | null,"area_text"?: string | null,"business_id"?: string | null,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"lat"?: number | null,"line1"?: string,"line2"?: string | null,"lng"?: number | null,"member_id"?: string | null,"pincode"?: string | null,"state"?: string | null,"type"?: string,"updated_at"?: string,"updated_by"?: string | null,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "addresses_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "addresses_business_fk"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "addresses_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"app_settings": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"id": string,"key": string,"updated_at": string,"updated_by": string | null,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"key": string,"updated_at"?: string,"updated_by"?: string | null,"value": NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"key"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"areas": {
                  Row: {
                    "aliases": (string)[],"city": string,"created_at": string,"created_by": string | null,"id": string,"name_en": string,"name_hi": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aliases"?: (string)[],"city"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"name_en": string,"name_hi"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "aliases"?: (string)[],"city"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"name_en"?: string,"name_hi"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_role": string | null,"changed_fields": (string)[] | null,"context": string | null,"id": number,"new_values": Json | null,"occurred_at": string,"old_values": Json | null,"record_id": string | null,"table_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_role"?: string | null,"changed_fields"?: (string)[] | null,"context"?: string | null,"id"?: never,"new_values"?: Json | null,"occurred_at"?: string,"old_values"?: Json | null,"record_id"?: string | null,"table_name"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_role"?: string | null,"changed_fields"?: (string)[] | null,"context"?: string | null,"id"?: never,"new_values"?: Json | null,"occurred_at"?: string,"old_values"?: Json | null,"record_id"?: string | null,"table_name"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"business_categories": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"name_en": string,"name_hi": string | null,"parent_id": string | null,"slug": string,"sort_order": number,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"name_en": string,"name_hi"?: string | null,"parent_id"?: string | null,"slug": string,"sort_order"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"name_en"?: string,"name_hi"?: string | null,"parent_id"?: string | null,"slug"?: string,"sort_order"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "business_categories"
      referencedColumns: ["id"]
    }
                  ]
                },"business_owners": {
                  Row: {
                    "business_id": string,"created_at": string,"created_by": string | null,"id": string,"member_id": string,"role": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"member_id": string,"role"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"member_id"?: string,"role"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_owners_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_owners_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"businesses": {
                  Row: {
                    "areas_served": (string)[],"branches": (string)[],"brands": (string)[],"category_id": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string | null,"email": string | null,"established_year": number | null,"gstin": string | null,"id": string,"import_key": string | null,"is_manufacturer": boolean,"is_retail": boolean,"is_wholesale": boolean,"listing_status": string,"logo_path": string | null,"name": string,"needs_owner": boolean,"phone_visibility": string,"phones": (string)[],"photo_paths": (string)[],"products": (string)[],"public_listing": boolean,"slug": string,"subcategory_ids": (string)[],"updated_at": string,"updated_by": string | null,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "areas_served"?: (string)[],"branches"?: (string)[],"brands"?: (string)[],"category_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string | null,"email"?: string | null,"established_year"?: number | null,"gstin"?: string | null,"id"?: string,"import_key"?: string | null,"is_manufacturer"?: boolean,"is_retail"?: boolean,"is_wholesale"?: boolean,"listing_status"?: string,"logo_path"?: string | null,"name": string,"needs_owner"?: boolean,"phone_visibility"?: string,"phones"?: (string)[],"photo_paths"?: (string)[],"products"?: (string)[],"public_listing"?: boolean,"slug": string,"subcategory_ids"?: (string)[],"updated_at"?: string,"updated_by"?: string | null,"website"?: string | null
                  }
                  Update: {
                    "areas_served"?: (string)[],"branches"?: (string)[],"brands"?: (string)[],"category_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string | null,"email"?: string | null,"established_year"?: number | null,"gstin"?: string | null,"id"?: string,"import_key"?: string | null,"is_manufacturer"?: boolean,"is_retail"?: boolean,"is_wholesale"?: boolean,"listing_status"?: string,"logo_path"?: string | null,"name"?: string,"needs_owner"?: boolean,"phone_visibility"?: string,"phones"?: (string)[],"photo_paths"?: (string)[],"products"?: (string)[],"public_listing"?: boolean,"slug"?: string,"subcategory_ids"?: (string)[],"updated_at"?: string,"updated_by"?: string | null,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "businesses_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "business_categories"
      referencedColumns: ["id"]
    }
                  ]
                },"change_requests": {
                  Row: {
                    "changes": NonNullable<Json>,"created_at": string,"created_by": string | null,"decided_at": string | null,"decided_by": string | null,"id": string,"kind": string,"member_id": string | null,"note": string | null,"requested_by": string | null,"status": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "changes"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"decided_at"?: string | null,"decided_by"?: string | null,"id"?: string,"kind": string,"member_id"?: string | null,"note"?: string | null,"requested_by"?: string | null,"status"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "changes"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"decided_at"?: string | null,"decided_by"?: string | null,"id"?: string,"kind"?: string,"member_id"?: string | null,"note"?: string | null,"requested_by"?: string | null,"status"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "change_requests_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"committee_terms": {
                  Row: {
                    "body": string,"created_at": string,"created_by": string | null,"from_date": string | null,"id": string,"import_key": string | null,"member_id": string,"role": string,"role_label": string | null,"to_date": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"created_by"?: string | null,"from_date"?: string | null,"id"?: string,"import_key"?: string | null,"member_id": string,"role": string,"role_label"?: string | null,"to_date"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"created_by"?: string | null,"from_date"?: string | null,"id"?: string,"import_key"?: string | null,"member_id"?: string,"role"?: string,"role_label"?: string | null,"to_date"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "committee_terms_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"consents": {
                  Row: {
                    "consent_type": string,"created_at": string,"created_by": string | null,"given": boolean,"given_at": string,"id": string,"member_id": string,"method": string,"note": string | null,"text_version": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_type": string,"created_at"?: string,"created_by"?: string | null,"given": boolean,"given_at"?: string,"id"?: string,"member_id": string,"method": string,"note"?: string | null,"text_version"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "consent_type"?: string,"created_at"?: string,"created_by"?: string | null,"given"?: boolean,"given_at"?: string,"id"?: string,"member_id"?: string,"method"?: string,"note"?: string | null,"text_version"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "consents_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"duplicate_candidates": {
                  Row: {
                    "confidence": number | null,"created_at": string,"created_by": string | null,"decided_at": string | null,"decided_by": string | null,"decision_note": string | null,"id": string,"import_key": string | null,"member_a_id": string,"member_b_id": string,"reason": string | null,"status": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "confidence"?: number | null,"created_at"?: string,"created_by"?: string | null,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"id"?: string,"import_key"?: string | null,"member_a_id": string,"member_b_id": string,"reason"?: string | null,"status"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "confidence"?: number | null,"created_at"?: string,"created_by"?: string | null,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"id"?: string,"import_key"?: string | null,"member_a_id"?: string,"member_b_id"?: string,"reason"?: string | null,"status"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "duplicate_candidates_member_a_id_fkey"
      columns: ["member_a_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "duplicate_candidates_member_b_id_fkey"
      columns: ["member_b_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"event_sponsorships": {
                  Row: {
                    "amount": number | null,"created_at": string,"created_by": string | null,"event_id": string,"household_id": string | null,"id": string,"import_key": string | null,"member_id": string | null,"notes": string | null,"sponsor_name": string | null,"sponsorship_type": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"created_at"?: string,"created_by"?: string | null,"event_id": string,"household_id"?: string | null,"id"?: string,"import_key"?: string | null,"member_id"?: string | null,"notes"?: string | null,"sponsor_name"?: string | null,"sponsorship_type": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "amount"?: number | null,"created_at"?: string,"created_by"?: string | null,"event_id"?: string,"household_id"?: string | null,"id"?: string,"import_key"?: string | null,"member_id"?: string | null,"notes"?: string | null,"sponsor_name"?: string | null,"sponsorship_type"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_sponsorships_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_sponsorships_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "households"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_sponsorships_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "banner_path": string | null,"created_at": string,"created_by": string | null,"description": string | null,"details": NonNullable<Json>,"id": string,"import_key": string | null,"starts_on": string | null,"title_en": string,"title_hi": string | null,"updated_at": string,"updated_by": string | null,"venue": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "banner_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"details"?: NonNullable<Json>,"id"?: string,"import_key"?: string | null,"starts_on"?: string | null,"title_en": string,"title_hi"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"venue"?: string | null
                  }
                  Update: {
                    "banner_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"details"?: NonNullable<Json>,"id"?: string,"import_key"?: string | null,"starts_on"?: string | null,"title_en"?: string,"title_hi"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"venue"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"gotras": {
                  Row: {
                    "aliases": (string)[],"created_at": string,"created_by": string | null,"id": string,"name_en": string,"name_hi": string | null,"needs_review": boolean,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aliases"?: (string)[],"created_at"?: string,"created_by"?: string | null,"id"?: string,"name_en": string,"name_hi"?: string | null,"needs_review"?: boolean,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "aliases"?: (string)[],"created_at"?: string,"created_by"?: string | null,"id"?: string,"name_en"?: string,"name_hi"?: string | null,"needs_review"?: boolean,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"household_members": {
                  Row: {
                    "created_at": string,"created_by": string | null,"household_id": string,"id": string,"member_id": string,"relationship_to_head": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"household_id": string,"id"?: string,"member_id": string,"relationship_to_head"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"household_id"?: string,"id"?: string,"member_id"?: string,"relationship_to_head"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "household_members_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "households"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "household_members_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"households": {
                  Row: {
                    "created_at": string,"created_by": string | null,"head_member_id": string | null,"id": string,"name": string,"notes": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"head_member_id"?: string | null,"id"?: string,"name": string,"notes"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"head_member_id"?: string | null,"id"?: string,"name"?: string,"notes"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "households_head_member_id_fkey"
      columns: ["head_member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"import_batches": {
                  Row: {
                    "created_at": string,"created_by": string | null,"dry_run": boolean,"file_name": string,"file_sha256": string,"finished_at": string | null,"id": string,"report": Json | null,"started_at": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"dry_run"?: boolean,"file_name": string,"file_sha256": string,"finished_at"?: string | null,"id"?: string,"report"?: Json | null,"started_at"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"dry_run"?: boolean,"file_name"?: string,"file_sha256"?: string,"finished_at"?: string | null,"id"?: string,"report"?: Json | null,"started_at"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"import_rows": {
                  Row: {
                    "batch_id": string,"created_at": string,"created_by": string | null,"entry_key": string | null,"id": string,"message": string | null,"raw": NonNullable<Json>,"row_number": number,"sheet": string,"status": string,"target_id": string | null,"target_table": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"created_at"?: string,"created_by"?: string | null,"entry_key"?: string | null,"id"?: string,"message"?: string | null,"raw": NonNullable<Json>,"row_number": number,"sheet": string,"status": string,"target_id"?: string | null,"target_table"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "batch_id"?: string,"created_at"?: string,"created_by"?: string | null,"entry_key"?: string | null,"id"?: string,"message"?: string | null,"raw"?: NonNullable<Json>,"row_number"?: number,"sheet"?: string,"status"?: string,"target_id"?: string | null,"target_table"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "import_rows_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "import_batches"
      referencedColumns: ["id"]
    }
                  ]
                },"member_contacts": {
                  Row: {
                    "created_at": string,"created_by": string | null,"digits": string | null,"id": string,"invalid_reason": string | null,"is_primary": boolean,"is_valid": boolean,"is_verified": boolean,"member_id": string,"type": string,"updated_at": string,"updated_by": string | null,"value": string,"value_raw": string | null,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"digits"?: never,"id"?: string,"invalid_reason"?: string | null,"is_primary"?: boolean,"is_valid"?: boolean,"is_verified"?: boolean,"member_id": string,"type": string,"updated_at"?: string,"updated_by"?: string | null,"value": string,"value_raw"?: string | null,"visibility"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"digits"?: never,"id"?: string,"invalid_reason"?: string | null,"is_primary"?: boolean,"is_valid"?: boolean,"is_verified"?: boolean,"member_id"?: string,"type"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: string,"value_raw"?: string | null,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "member_contacts_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"member_notes": {
                  Row: {
                    "body": string,"created_at": string,"created_by": string | null,"id": string,"member_id": string,"source": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"member_id": string,"source"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"member_id"?: string,"source"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "member_notes_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"members": {
                  Row: {
                    "admitted_on": string | null,"created_at": string,"created_by": string | null,"data_source": string,"date_of_birth": string | null,"deleted_at": string | null,"directory_consent": string,"extra_photo_paths": (string)[],"father_or_husband_name_en": string | null,"father_or_husband_name_hi": string | null,"first_name": string | null,"full_name_en": string,"full_name_hi": string | null,"gender": string | null,"gotra_id": string | null,"gotra_raw": string | null,"id": string,"import_key": string | null,"is_outstation": boolean,"member_code": string,"membership_status": string,"merged_into_id": string | null,"native_village_id": string | null,"native_village_raw": string | null,"occupation_type": string | null,"outstation_samaj_id": string | null,"photo_path": string | null,"primary_rrs_no": string | null,"relation_type": string | null,"rrs_numbers": (string)[],"salutation": string | null,"search_key": string | null,"search_text": string | null,"source_entry_ids": (string)[],"updated_at": string,"updated_by": string | null,"verification_status": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "admitted_on"?: string | null,"created_at"?: string,"created_by"?: string | null,"data_source"?: string,"date_of_birth"?: string | null,"deleted_at"?: string | null,"directory_consent"?: string,"extra_photo_paths"?: (string)[],"father_or_husband_name_en"?: string | null,"father_or_husband_name_hi"?: string | null,"first_name"?: string | null,"full_name_en": string,"full_name_hi"?: string | null,"gender"?: string | null,"gotra_id"?: string | null,"gotra_raw"?: string | null,"id"?: string,"import_key"?: string | null,"is_outstation"?: boolean,"member_code"?: string,"membership_status"?: string,"merged_into_id"?: string | null,"native_village_id"?: string | null,"native_village_raw"?: string | null,"occupation_type"?: string | null,"outstation_samaj_id"?: string | null,"photo_path"?: string | null,"primary_rrs_no"?: string | null,"relation_type"?: string | null,"rrs_numbers"?: (string)[],"salutation"?: string | null,"search_key"?: string | null,"search_text"?: string | null,"source_entry_ids"?: (string)[],"updated_at"?: string,"updated_by"?: string | null,"verification_status"?: string,"verified_at"?: string | null
                  }
                  Update: {
                    "admitted_on"?: string | null,"created_at"?: string,"created_by"?: string | null,"data_source"?: string,"date_of_birth"?: string | null,"deleted_at"?: string | null,"directory_consent"?: string,"extra_photo_paths"?: (string)[],"father_or_husband_name_en"?: string | null,"father_or_husband_name_hi"?: string | null,"first_name"?: string | null,"full_name_en"?: string,"full_name_hi"?: string | null,"gender"?: string | null,"gotra_id"?: string | null,"gotra_raw"?: string | null,"id"?: string,"import_key"?: string | null,"is_outstation"?: boolean,"member_code"?: string,"membership_status"?: string,"merged_into_id"?: string | null,"native_village_id"?: string | null,"native_village_raw"?: string | null,"occupation_type"?: string | null,"outstation_samaj_id"?: string | null,"photo_path"?: string | null,"primary_rrs_no"?: string | null,"relation_type"?: string | null,"rrs_numbers"?: (string)[],"salutation"?: string | null,"search_key"?: string | null,"search_text"?: string | null,"source_entry_ids"?: (string)[],"updated_at"?: string,"updated_by"?: string | null,"verification_status"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "members_gotra_id_fkey"
      columns: ["gotra_id"]
isOneToOne: false
      referencedRelation: "gotras"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "members_merged_into_id_fkey"
      columns: ["merged_into_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "members_native_village_id_fkey"
      columns: ["native_village_id"]
isOneToOne: false
      referencedRelation: "villages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "members_outstation_samaj_id_fkey"
      columns: ["outstation_samaj_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "amount": number | null,"created_at": string,"created_by": string | null,"fy": string | null,"id": string,"member_id": string,"mode": string | null,"paid_on": string | null,"receipt_no": string | null,"remarks": string | null,"type": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"created_at"?: string,"created_by"?: string | null,"fy"?: string | null,"id"?: string,"member_id": string,"mode"?: string | null,"paid_on"?: string | null,"receipt_no"?: string | null,"remarks"?: string | null,"type": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "amount"?: number | null,"created_at"?: string,"created_by"?: string | null,"fy"?: string | null,"id"?: string,"member_id"?: string,"mode"?: string | null,"paid_on"?: string | null,"receipt_no"?: string | null,"remarks"?: string | null,"type"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"organisations": {
                  Row: {
                    "address": string | null,"city": string | null,"contact_person": string | null,"created_at": string,"created_by": string | null,"deleted_at": string | null,"email": string | null,"id": string,"import_key": string | null,"kind": string,"name_en": string,"name_hi": string | null,"notes": string | null,"phones": (string)[],"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"city"?: string | null,"contact_person"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"email"?: string | null,"id"?: string,"import_key"?: string | null,"kind"?: string,"name_en": string,"name_hi"?: string | null,"notes"?: string | null,"phones"?: (string)[],"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"city"?: string | null,"contact_person"?: string | null,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"email"?: string | null,"id"?: string,"import_key"?: string | null,"kind"?: string,"name_en"?: string,"name_hi"?: string | null,"notes"?: string | null,"phones"?: (string)[],"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"created_by": string | null,"display_name": string | null,"id": string,"member_id": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"display_name"?: string | null,"id": string,"member_id"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"display_name"?: string | null,"id"?: string,"member_id"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"relationships": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"member_id": string,"related_member_id": string,"relation": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"member_id": string,"related_member_id": string,"relation": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"member_id"?: string,"related_member_id"?: string,"relation"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "relationships_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "relationships_related_member_id_fkey"
      columns: ["related_member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"user_roles": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"role": string,"updated_at": string,"updated_by": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"role": string,"updated_at"?: string,"updated_by"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"role"?: string,"updated_at"?: string,"updated_by"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"villages": {
                  Row: {
                    "aliases": (string)[],"created_at": string,"created_by": string | null,"district": string | null,"id": string,"name_en": string,"name_hi": string | null,"needs_review": boolean,"state": string,"tehsil": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "aliases"?: (string)[],"created_at"?: string,"created_by"?: string | null,"district"?: string | null,"id"?: string,"name_en": string,"name_hi"?: string | null,"needs_review"?: boolean,"state"?: string,"tehsil"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "aliases"?: (string)[],"created_at"?: string,"created_by"?: string | null,"district"?: string | null,"id"?: string,"name_en"?: string,"name_hi"?: string | null,"needs_review"?: boolean,"state"?: string,"tehsil"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "audit_actor_emails":
{ Args: { "p_ids": (string)[] }; Returns: {
              "email": string,"user_id": string
            }[]
                           },
"consonants_of":
{ Args: { "k": string }; Returns: string
                           },
"enable_standard_triggers":
{ Args: { "tbl": unknown }; Returns: undefined
                           },
"has_any_role":
{ Args: { "roles": (string)[] }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_super_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"log_admin_action":
{ Args: { "p_action": string,"p_details"?: Json }; Returns: undefined
                           },
"mark_not_duplicate":
{ Args: { "p_candidate_id": string,"p_note"?: string }; Returns: undefined
                           },
"merge_members":
{ Args: { "p_choices"?: Json,"p_drop": string,"p_keep": string }; Returns: string
                           },
"my_roles":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"name_key":
{ Args: { "input": string }; Returns: string
                           },
"refresh_member_search":
{ Args: { "p_member_ids": (string)[] }; Returns: undefined
                           },
"search_members":
{ Args: { "p_area_id"?: string,"p_category_id"?: string,"p_district"?: string,"p_gotra_id"?: string,"p_include_deleted"?: boolean,"p_limit"?: number,"p_occupation"?: string,"p_offset"?: number,"p_query"?: string,"p_status"?: string,"p_village_id"?: string }; Returns: {
              "member_id": string,"score": number,"total_count": number
            }[]
                           },
"search_text_of":
{ Args: { "input": string }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
