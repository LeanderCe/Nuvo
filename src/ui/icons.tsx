// Line symbols for the answer cards (lucide icons, bundled so the kiosk works offline).
// Key: "<question id>:<option value>". Options without a symbol simply show none.
import {
  Activity, Armchair, BatteryLow, Bike, BookOpen, Brain, Briefcase, CalendarClock, Candy, Check, CircleHelp, CircleSlash, Clock, Cloud,
  Swords, CloudSun, Dumbbell, Ellipsis, EyeOff, Feather, Flame, Flower2, Footprints, Gamepad2, Headphones, Heart, HeartPulse, House, Laptop,
  Leaf, Plus, Mars, Meh, MessageCircle, MonitorOff, Moon, Mountain, Music, PenLine, PersonStanding, Power, Salad, Scale, SignalHigh,
  SignalLow, SignalMedium, SignalZero, Smartphone, Smile, Sun, SunMedium, Sunrise, Sunset, Timer, Trees, Tv, Users, Utensils, Venus,
  Wallet, Watch, Waves, Wind, X, Zap, Baby, Circle, Carrot, Sprout, Fish, BadgeCheck,
  type LucideIcon,
} from 'lucide-react';

export const ICONS: Record<string, LucideIcon> = {
  'C2:agree': Check, 'C2:decline': X,
  'C5:female': Venus, 'C5:male': Mars, 'C5:na': EyeOff,
  'C6:no': Circle, 'C6:yes': Baby, 'C6:na': EyeOff,
  'C7:stronger': Dumbbell, 'C7:lose': Scale, 'C7:fitter': HeartPulse, 'C7:energy': Zap, 'C7:sleep': Moon, 'C7:stress': Leaf, 'C7:eat': Salad, 'C7:focus': Brain,
  'C9:apple': Watch, 'C9:fitbit': Activity, 'C9:samsung': Smartphone, 'C9:polar': HeartPulse, 'C9:other': Ellipsis, 'C9:none': CircleSlash,
  'F1:strength': Dumbbell, 'F1:lean': Flame, 'F1:stamina': HeartPulse, 'F1:mobility': PersonStanding, 'F1:healthy': Heart,
  'F3:never': SignalZero, 'F3:lt6m': SignalLow, 'F3:6to24m': SignalMedium, 'F3:2y': SignalHigh,
  'F6:gym': Dumbbell, 'F6:home_equipment': House, 'F6:home_none': Armchair, 'F6:outdoors': Trees, 'F6:classes': Users,
  'F7:lifting': Dumbbell, 'F7:running': Wind, 'F7:cycling': Bike, 'F7:swimming': Waves, 'F7:hiit': Timer, 'F7:yoga': Flower2, 'F7:team': Users, 'F7:walking': Footprints, 'F7:climbing': Mountain, 'F7:martial_arts': Swords, 'F7:dance': Music, 'F7:other': Plus,
  'F8:time': Clock, 'F8:irregular': CalendarClock, 'F8:dontknow': CircleHelp, 'F8:energy': BatteryLow, 'F8:bored': Meh, 'F8:expensive': Wallet,
  'N1:lose': Scale, 'N1:gain': Dumbbell, 'N1:energy': Zap, 'N1:healthier': Salad, 'N1:focus': Brain, 'N1:bloating': Feather,
  'N4:everything': Utensils, 'N4:vegetarian': Carrot, 'N4:vegan': Sprout, 'N4:pescatarian': Fish, 'N4:halal': BadgeCheck, 'N4:kosher': BadgeCheck,
  'N5:dip': BatteryLow, 'N5:tired_morning': Sunrise, 'N5:hungry': Utensils, 'N5:cravings': Candy, 'N5:bloated': Cloud, 'N5:focus': Brain, 'N5:fine': Smile,
  'B1:fall_asleep': Moon, 'B1:wake_rested': Sunrise, 'B1:calmer': Leaf, 'B1:switch_off': Power, 'B1:focus': Brain, 'B1:mood': Smile,
  'B4:before10': Sunrise, 'B4:10to12': SunMedium, 'B4:12to14': Sun, 'B4:14to16': CloudSun, 'B4:after16': Sunset, 'B4:none': CircleSlash,
  'B5:screen': Laptop, 'B5:social': MessageCircle, 'B5:work': Briefcase, 'B5:gaming': Gamepad2, 'B5:tv': Tv, 'B5:read': BookOpen, 'B5:music': Music, 'B5:stretch': Flower2, 'B5:noscreen': MonitorOff,
  'B7:walk': Footprints, 'B7:breathing': Wind, 'B7:meditation': Flower2, 'B7:writing': PenLine, 'B7:exercise': Dumbbell, 'B7:music': Headphones, 'B7:friends': Users, 'B7:reading': BookOpen,
};
