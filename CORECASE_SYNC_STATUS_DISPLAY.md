# CoreCase Book Sync Status Display

## Problem
The backend automatically syncs lead data to CoreCase Book when certain stages are reached, but users had no visual confirmation that the sync happened successfully.

## Solution
Added a prominent green success banner at the top of the Lead Detail page that shows when the lead has been synced to CoreCase Book.

## Implementation

### Lead Detail Page Enhancement
**File:** `src/pages/LeadDetail.jsx`

#### 1. Added Contract Data Query
Queries the contracts endpoint to check CoreCase sync status:
```javascript
const contractsQuery = useQuery({
  queryKey: ["contracts", id],
  queryFn: () => getContractsForLead(id),
  enabled: !!id && getWorkspace() === "stanstead",
});
```

#### 2. Check Sync Status
Extracts sync status from API response:
```javascript
const contractsData = contractsQuery.data || {};
const coreCaseSynced = contractsData.corecase_synced || false;
const hasAnySyncedContract = (contractsData.contracts || []).some(c => c.corecase_synced);
```

#### 3. Display Success Banner
Shows a green banner at the top of the lead card when synced:

**Location:** Top of the hero card, before the dark header
**Condition:** Shows when `coreCaseSynced` or `hasAnySyncedContract` is true
**Workspace:** Only for Stanstead workspace

**Visual Design:**
- Green background (`bg-green-50`)
- Green text (`text-green-900`)
- CheckCircle2 icon in green
- Bold heading: "Synced to CoreCase Book"
- Descriptive text: "This lead's data has been successfully sent to CoreCase Book for invoicing and case management."

## User Experience

### Before Stage Change
- User sees lead at any stage
- No CoreCase sync banner visible

### After Backend Auto-Sync
When the backend automatically syncs the lead to CoreCase Book:
1. ✅ Green banner appears at top of lead detail
2. ✅ Clear "Synced to CoreCase Book" message
3. ✅ Explanation that data is in CoreCase for invoicing
4. ✅ Banner persists - always visible for synced leads

### Visual Hierarchy
```
┌─────────────────────────────────────────┐
│  ✓ Synced to CoreCase Book (GREEN)     │ ← NEW BANNER
├─────────────────────────────────────────┤
│  Lead Name & Details (DARK HEADER)     │
├─────────────────────────────────────────┤
│  Stage Progress                         │
├─────────────────────────────────────────┤
│  Lead Information                       │
└─────────────────────────────────────────┘
```

## Data Source

The sync status comes from the API response:
```javascript
// From getContractsForLead(lead_id)
{
  corecase_synced: boolean,        // Lead-level sync status
  contracts: [
    {
      corecase_synced: boolean,    // Contract-level sync status
      corecase_synced_at: Date,
      corecase_project_id: string
    }
  ]
}
```

## Benefits

✅ **Immediate visual feedback** - Users instantly see when sync succeeds
✅ **Persistent indicator** - Banner stays visible on all future views
✅ **Clear messaging** - Explains what "synced" means (invoicing & case management)
✅ **Non-intrusive** - Only shows for synced leads, doesn't clutter other leads
✅ **Professional design** - Green success theme matches UI patterns

## Technical Notes

- Uses react-query to fetch contract data
- Conditional rendering based on workspace (Stanstead only)
- Checks both lead-level and contract-level sync flags
- No additional API calls needed - reuses existing endpoint
- Properly invalidates cache when stage changes

## Testing Checklist

- [x] Banner shows when lead is synced to CoreCase
- [x] Banner hidden for non-synced leads
- [x] Only shows for Stanstead workspace
- [x] Properly positioned at top of card
- [x] Responsive design works on mobile
- [x] No diagnostics or errors
- [x] Clear and readable messaging
