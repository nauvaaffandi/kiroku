// Default category master data bundled with the app.
// Seeded on first launch so every user starts with a ready category tree.
// isDefault marks a category as builtin (app-supplied) versus user-created.
export type CategoryNature = 'need' | 'want' | 'must'

export interface DefaultCategory {
	name: string
	color: string
	show: boolean
	nature: CategoryNature
	sub: boolean
	parentName: string | null
	icon: string
	isDefault: true
}

export const DEFAULT_CATEGORIES: DefaultCategory[] = [
	{ name: 'food & drink', color: 'rgb(239, 68, 68)', show: true, nature: 'need', sub: false, parentName: null, icon: 'Utensils', isDefault: true },
	{ name: 'bar, cafe', color: 'rgb(239, 68, 68)', show: true, nature: 'want', sub: true, parentName: 'food & drink', icon: 'Wine', isDefault: true },
	{ name: 'groceries', color: 'rgb(239, 68, 68)', show: true, nature: 'need', sub: true, parentName: 'food & drink', icon: 'Can', isDefault: true },
	{ name: 'restaurant, fast-food', color: 'rgb(239, 68, 68)', show: true, nature: 'need', sub: true, parentName: 'food & drink', icon: 'HandPlatter', isDefault: true },
	{ name: 'shopping', color: 'rgb(56, 189, 248)', show: true, nature: 'want', sub: false, parentName: null, icon: 'Handbag', isDefault: true },
	{ name: 'clothes, & shoes', color: 'rgb(56, 189, 248)', show: true, nature: 'need', sub: true, parentName: 'shopping', icon: 'Shirt', isDefault: true },
	{ name: 'drug-store, chenist', color: 'rgb(56, 189, 248)', show: true, nature: 'need', sub: true, parentName: 'shopping', icon: 'Pill', isDefault: true },
	{ name: 'ellectronics, accessories', color: 'rgb(56, 189, 248)', show: true, nature: 'want', sub: true, parentName: 'shopping', icon: 'Computer', isDefault: true },
	{ name: 'free time', color: 'rgb(56, 189, 248)', show: true, nature: 'want', sub: true, parentName: 'shopping', icon: 'FaceSlightlySmiling', isDefault: true },
	{ name: 'gifts & joy', color: 'rgb(56, 189, 248)', show: true, nature: 'want', sub: true, parentName: 'shopping', icon: 'Gift', isDefault: true },
	{ name: 'healty & beauty', color: 'rgb(56, 189, 248)', show: true, nature: 'want', sub: true, parentName: 'shopping', icon: 'PillBottle', isDefault: true },
	{ name: 'home, garden', color: 'rgb(56, 189, 248)', show: true, nature: 'want', sub: true, parentName: 'shopping', icon: 'House', isDefault: true },
	{ name: 'jewels & accessories', color: 'rgb(56, 189, 248)', show: true, nature: 'want', sub: true, parentName: 'shopping', icon: 'Gem', isDefault: true },
	{ name: 'kids', color: 'rgb(56, 189, 248)', show: true, nature: 'need', sub: true, parentName: 'shopping', icon: 'Baby', isDefault: true },
	{ name: 'pets, animal', color: 'rgb(56, 189, 248)', show: true, nature: 'want', sub: true, parentName: 'shopping', icon: 'PawPrint', isDefault: true },
	{ name: 'realty', color: 'rgb(236, 72, 153)', show: true, nature: 'want', sub: true, parentName: 'investment', icon: 'Building2', isDefault: true },
	{ name: 'rental income', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: true, parentName: 'income', icon: 'HousePlus', isDefault: true },
	{ name: 'sale', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: true, parentName: 'income', icon: 'Tag', isDefault: true },
	{ name: 'savings', color: 'rgb(236, 72, 153)', show: true, nature: 'want', sub: true, parentName: 'investment', icon: 'PiggyBank', isDefault: true },
	{ name: 'software, apps, games', color: 'rgb(129, 149, 245)', show: true, nature: 'want', sub: true, parentName: 'communication & pc', icon: 'Gamepad2', isDefault: true },
	{ name: 'taxes', color: 'rgb(14, 165, 233)', show: true, nature: 'must', sub: true, parentName: 'financial expenses', icon: 'FileSpreadsheet', isDefault: true },
	{ name: 'tv, streaming', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'Tv', isDefault: true },
	{ name: 'vehicles, chattels', color: 'rgb(236, 72, 153)', show: true, nature: 'want', sub: true, parentName: 'investment', icon: 'CarFront', isDefault: true },
	{ name: 'wage, invoices', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: true, parentName: 'income', icon: 'FileText', isDefault: true },
	{ name: 'wellness beauty', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'Sparkles', isDefault: true },
	{ name: 'refund(tax)', color: 'rgb(250, 204, 21)', show: true, nature: 'must', sub: true, parentName: 'income', icon: 'BanknoteArrowDown', isDefault: true },
	{ name: 'active sport & fitness', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'Dumbbell', isDefault: true },
	{ name: 'alcohol & tobacco', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'BottleWine', isDefault: true },
	{ name: 'books, audio, subcriptions', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'BookOpen', isDefault: true },
	{ name: 'charity & gifts', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'Gift', isDefault: true },
	{ name: 'culture, sport events', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'HandFist', isDefault: true },
	{ name: 'education, development', color: 'rgb(74, 222, 128)', show: true, nature: 'need', sub: true, parentName: 'life & entertainment', icon: 'GraduationCap', isDefault: true },
	{ name: 'health care, doctor', color: 'rgb(74, 222, 128)', show: true, nature: 'need', sub: true, parentName: 'life & entertainment', icon: 'BriefcaseMedical', isDefault: true },
	{ name: 'hobbies', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'Heart', isDefault: true },
	{ name: 'holiday, trips, events', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'Parasol', isDefault: true },
	{ name: 'advisory', color: 'rgb(14, 165, 233)', show: true, nature: 'want', sub: true, parentName: 'financial expenses', icon: 'MessageCircleQuestion', isDefault: true },
	{ name: 'charges, fees', color: 'rgb(14, 165, 233)', show: true, nature: 'must', sub: true, parentName: 'financial expenses', icon: 'ReceiptText', isDefault: true },
	{ name: 'checks, coupons', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: true, parentName: 'income', icon: 'TicketCheck', isDefault: true },
	{ name: 'child support', color: 'rgb(14, 165, 233)', show: true, nature: 'must', sub: true, parentName: 'financial expenses', icon: 'Baby', isDefault: true },
	{ name: 'child support', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: true, parentName: 'income', icon: 'Baby', isDefault: true },
	{ name: 'collections', color: 'rgb(236, 72, 153)', show: true, nature: 'want', sub: true, parentName: 'investment', icon: 'HandCoins', isDefault: true },
	{ name: 'communication & pc', color: 'rgb(129, 149, 245)', show: true, nature: 'need', sub: false, parentName: null, icon: 'MessagesSquare', isDefault: true },
	{ name: 'dividens, interest', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: true, parentName: 'income', icon: 'ChartNoAxesCombined', isDefault: true },
	{ name: 'dues & grants', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: true, parentName: 'income', icon: 'HandCoins', isDefault: true },
	{ name: 'financial expenses', color: 'rgb(14, 165, 233)', show: true, nature: 'must', sub: false, parentName: null, icon: 'Receipt', isDefault: true },
	{ name: 'financial investment', color: 'rgb(236, 72, 153)', show: true, nature: 'want', sub: true, parentName: 'investment', icon: 'ChartCandlestick', isDefault: true },
	{ name: 'fines', color: 'rgb(14, 165, 233)', show: true, nature: 'must', sub: true, parentName: 'financial expenses', icon: 'Gavel', isDefault: true },
	{ name: 'gifts', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: true, parentName: 'income', icon: 'Gift', isDefault: true },
	{ name: 'income', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: false, parentName: null, icon: 'Wallet', isDefault: true },
	{ name: 'insurances', color: 'rgb(14, 165, 233)', show: true, nature: 'need', sub: true, parentName: 'financial expenses', icon: 'ShieldCheck', isDefault: true },
	{ name: 'internet', color: 'rgb(129, 149, 245)', show: true, nature: 'need', sub: true, parentName: 'communication & pc', icon: 'Globe', isDefault: true },
	{ name: 'investment', color: 'rgb(236, 72, 153)', show: true, nature: 'want', sub: false, parentName: null, icon: 'TrendingUp', isDefault: true },
	{ name: 'lending, renting', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: true, parentName: 'income', icon: 'ArrowLeftRight', isDefault: true },
	{ name: 'life events', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'CalendarHeart', isDefault: true },
	{ name: 'loan, interest', color: 'rgb(14, 165, 233)', show: true, nature: 'must', sub: true, parentName: 'financial expenses', icon: 'Landmark', isDefault: true },
	{ name: 'lottery, gambling', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: true, parentName: 'life & entertainment', icon: 'Dices', isDefault: true },
	{ name: 'stationery, tools', color: 'rgb(56, 189, 248)', show: true, nature: 'want', sub: true, parentName: 'shopping', icon: 'PencilRuler', isDefault: true },
	{ name: 'housing', color: 'rgb(245, 158, 11)', show: true, nature: 'must', sub: false, parentName: null, icon: 'HousePlus', isDefault: true },
	{ name: 'energy, utilities', color: 'rgb(245, 158, 11)', show: true, nature: 'must', sub: true, parentName: 'housing', icon: 'Lightbulb', isDefault: true },
	{ name: 'maintenances, repairs', color: 'rgb(245, 158, 11)', show: true, nature: 'need', sub: true, parentName: 'housing', icon: 'Hammer', isDefault: true },
	{ name: 'mortgage', color: 'rgb(245, 158, 11)', show: true, nature: 'must', sub: true, parentName: 'housing', icon: 'DollarSign', isDefault: true },
	{ name: 'property insurance', color: 'rgb(245, 158, 11)', show: true, nature: 'need', sub: true, parentName: 'housing', icon: 'BrickWallFire', isDefault: true },
	{ name: 'rent', color: 'rgb(245, 158, 11)', show: true, nature: 'must', sub: true, parentName: 'housing', icon: 'KeyRound', isDefault: true },
	{ name: 'services', color: 'rgb(245, 158, 11)', show: true, nature: 'must', sub: true, parentName: 'housing', icon: 'Toolbox', isDefault: true },
	{ name: 'transportation', color: 'rgb(113, 113, 122)', show: true, nature: 'need', sub: false, parentName: null, icon: 'TramFront', isDefault: true },
	{ name: 'bussines trips', color: 'rgb(113, 113, 122)', show: true, nature: 'need', sub: true, parentName: 'transportation', icon: 'BriefcaseBusiness', isDefault: true },
	{ name: 'long distance', color: 'rgb(113, 113, 122)', show: true, nature: 'want', sub: true, parentName: 'transportation', icon: 'Plane', isDefault: true },
	{ name: 'public transport', color: 'rgb(113, 113, 122)', show: true, nature: 'need', sub: true, parentName: 'transportation', icon: 'TrainFront', isDefault: true },
	{ name: 'taxi', color: 'rgb(113, 113, 122)', show: true, nature: 'want', sub: true, parentName: 'transportation', icon: 'CarTaxiFront', isDefault: true },
	{ name: 'vehicle', color: 'rgb(192, 82, 220)', show: true, nature: 'need', sub: false, parentName: null, icon: 'CarFront', isDefault: true },
	{ name: 'fuel', color: 'rgb(192, 82, 220)', show: true, nature: 'need', sub: true, parentName: 'vehicle', icon: 'Fuel', isDefault: true },
	{ name: 'leasing', color: 'rgb(192, 82, 220)', show: true, nature: 'must', sub: true, parentName: 'vehicle', icon: 'Coins', isDefault: true },
	{ name: 'parking', color: 'rgb(192, 82, 220)', show: true, nature: 'want', sub: true, parentName: 'vehicle', icon: 'CircleParking', isDefault: true },
	{ name: 'rentals', color: 'rgb(192, 82, 220)', show: true, nature: 'want', sub: true, parentName: 'vehicle', icon: 'KeyRound', isDefault: true },
	{ name: 'vehicle insurance', color: 'rgb(192, 82, 220)', show: true, nature: 'need', sub: true, parentName: 'vehicle', icon: 'IdCard', isDefault: true },
	{ name: 'vehicle maintenance', color: 'rgb(192, 82, 220)', show: true, nature: 'need', sub: true, parentName: 'vehicle', icon: 'Wrench', isDefault: true },
	{ name: 'life & entertainment', color: 'rgb(74, 222, 128)', show: true, nature: 'want', sub: false, parentName: null, icon: 'PersonStanding', isDefault: true },
	{ name: 'lottery, gambling', color: 'rgb(250, 204, 21)', show: true, nature: 'want', sub: true, parentName: 'income', icon: 'Dices', isDefault: true },
	{ name: 'other', color: 'rgb(161, 161, 161)', show: true, nature: 'want', sub: false, parentName: null, icon: 'Shapes', isDefault: true },
	{ name: 'phone, cell phone', color: 'rgb(129, 149, 245)', show: true, nature: 'need', sub: true, parentName: 'communication & pc', icon: 'Smartphone', isDefault: true },
	{ name: 'postal services', color: 'rgb(129, 149, 245)', show: true, nature: 'need', sub: true, parentName: 'communication & pc', icon: 'Mail', isDefault: true }
] as const

export default DEFAULT_CATEGORIES
