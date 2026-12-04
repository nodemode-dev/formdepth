from app.cmd.registry import Param

PARAMS = (
    Param("mask", "string", "A mask's id from project.list: write only through that mask. Empty for the whole picture.", False, 20),
    Param("mask_mode", "string", "subject keeps what the mask covers, background keeps the rest. Default subject.", False, 12),
    Param("fit", "boolean", "Stretch the depth range to the masked part, so a subject uses every grey level. Default false.", False),
)
