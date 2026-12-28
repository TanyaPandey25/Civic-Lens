import {
    Armchair,
    Building2,
    Droplets,
    Monitor,
    ShieldAlert,
    Sparkles,
    Tag,
    Zap
} from "lucide-react";

const ICONS = {
    "Electrical": Zap,
    "IT & Equipment": Monitor,
    "Furniture": Armchair,
    "Water": Droplets,
    "Sanitation": Sparkles,
    "Infrastructure": Building2,
    "Safety": ShieldAlert
};

// Category name with its own icon and colour. Colours are in theme.css.
function CategoryTag({ category }) {
    const Icon = ICONS[category] || Tag;

    return (
        <span className="category category-tag" data-category={category}>
            <Icon size={15} />
            {category}
        </span>
    );
}

export default CategoryTag;
