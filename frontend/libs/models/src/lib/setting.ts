/**
 * The shape the API actually returns: GET/PUT /admin/settings answer with
 * `SettingResponse(Key, GroupName, Value, ValueType, IsPublic, VerificationStatus, DescriptionAr)`.
 */
export interface SettingRow {
  key: string;
  groupName: string;
  value: string | null;
  valueType: string;
  isPublic: boolean;
  verificationStatus: string;
  descriptionAr: string | null;
  locale: string;
}

export interface SettingUpdate {
  key: string;
  locale?: string;
  value: string | null;
  verificationStatus: string;
}
