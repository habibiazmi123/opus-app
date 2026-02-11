export default function SettingsPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and billing preferences
        </p>
      </div>

      <div className="grid gap-8">
        {/* Profile Section */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-border pb-2">Profile</h2>
          <div className="grid gap-4 bg-card p-6 rounded-xl border border-border">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Full Name</label>
              <input 
                type="text" 
                defaultValue="Azmi"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm max-w-sm"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Email</label>
              <input 
                type="email" 
                defaultValue="azmi@example.com"
                disabled
                className="flex h-10 w-full rounded-md border border-input bg-muted px-3 py-2 text-sm max-w-sm cursor-not-allowed opacity-50"
              />
            </div>
            <button className="w-fit px-4 py-2 bg-primary text-background font-medium rounded-md hover:bg-primary/90 transition-colors">
              Save Changes
            </button>
          </div>
        </section>

        {/* Subscription */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold border-b border-border pb-2">Subscription</h2>
          <div className="bg-card p-6 rounded-xl border border-border flex items-center justify-between">
            <div>
              <h3 className="font-medium">Current Plan: Free Tier</h3>
              <p className="text-sm text-muted-foreground">120 minutes of processing / month</p>
            </div>
            <button className="px-4 py-2 border border-primary text-primary font-medium rounded-md hover:bg-primary/5 transition-colors">
              Upgrade to Pro
            </button>
          </div>
        </section>

        {/* API Keys */}
        <section className="space-y-4">
           <h2 className="text-xl font-semibold border-b border-border pb-2">API Keys</h2>
           <div className="bg-card p-6 rounded-xl border border-border space-y-4">
             <p className="text-sm text-muted-foreground">
               Use API keys to access the ViralClip AI API programmatically.
             </p>
             <div className="flex items-center gap-2">
               <code className="bg-muted px-3 py-2 rounded text-xs font-mono flex-1">
                 sk_live_...****************
               </code>
               <button className="text-sm text-primary hover:underline">Reveal</button>
             </div>
             <button className="text-sm bg-muted hover:bg-muted/80 px-3 py-2 rounded-md transition-colors">
               Generate New Key
             </button>
           </div>
        </section>
      </div>
    </div>
  );
}
