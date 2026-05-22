"use client"

import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Settings, Volume2, Image as ImageIcon, AlertTriangle, BookOpen, HelpCircle } from "lucide-react"
import { useGameSettings } from "@/contexts/game-settings"

export function GameSettingsPanel() {
  const settings = useGameSettings()

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="size-9">
          <Settings className="size-4" />
          <span className="sr-only">Game Settings</span>
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle className="font-display">Game Settings</SheetTitle>
          <SheetDescription>
            Customize your adventure experience
          </SheetDescription>
        </SheetHeader>
        
        <div className="mt-6 space-y-6">
          {/* AI Features */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              AI Features
            </h3>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Volume2 className="size-4 text-muted-foreground" />
                <Label htmlFor="voice" className="text-sm font-normal">
                  Voice Narration
                </Label>
              </div>
              <Switch
                id="voice"
                checked={settings.enableVoice}
                onCheckedChange={settings.setEnableVoice}
              />
            </div>
            <p className="text-xs text-muted-foreground ml-7">
              Listen to DM narrations with AI text-to-speech
            </p>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ImageIcon className="size-4 text-muted-foreground" />
                <Label htmlFor="images" className="text-sm font-normal">
                  Scene Images
                </Label>
              </div>
              <Switch
                id="images"
                checked={settings.enableImages}
                onCheckedChange={settings.setEnableImages}
              />
            </div>
            <p className="text-xs text-muted-foreground ml-7">
              Generate AI artwork for key story moments
            </p>
          </div>
          
          <Separator />
          
          {/* Content Settings */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              Content Settings
            </h3>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="size-4 text-amber-500" />
                <Label htmlFor="mature" className="text-sm font-normal">
                  Mature Mode
                </Label>
              </div>
              <Switch
                id="mature"
                checked={settings.matureMode}
                onCheckedChange={settings.setMatureMode}
              />
            </div>
            <p className="text-xs text-muted-foreground ml-7">
              Enable darker themes, violence, and adult content. 
              <span className="text-amber-500"> Not suitable for minors.</span>
            </p>
          </div>
          
          <Separator />
          
          {/* Help Links */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              Help
            </h3>
            
            <div className="space-y-2">
              <Button variant="ghost" className="w-full justify-start h-9 px-3" asChild>
                <a href="#" onClick={(e) => { e.preventDefault(); /* TODO: Open tutorial */ }}>
                  <BookOpen className="size-4 mr-2" />
                  How to Play
                </a>
              </Button>
              <Button variant="ghost" className="w-full justify-start h-9 px-3" asChild>
                <a href="#" onClick={(e) => { e.preventDefault(); /* TODO: Open rules */ }}>
                  <HelpCircle className="size-4 mr-2" />
                  D&D Rules Reference
                </a>
              </Button>
            </div>
          </div>
          
          <Separator />
          
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground">
              Eldoria: Living Realms v0.2.0
              <br />
              Powered by xAI Grok
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
