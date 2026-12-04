def hf_hub_download(*args, **kwargs):
    raise RuntimeError("FormDepth downloads models itself, pinned; give MoGe a local checkpoint.")
