from dataclasses import dataclass, field

FREE = "free"
CHOICE = "choice"

LICENCES = {
    "apache-2.0": ("Apache-2.0", "https://www.apache.org/licenses/LICENSE-2.0"),
    "mit": ("MIT", "https://opensource.org/license/mit"),
    "cc-by-nc-4.0": ("CC BY-NC 4.0", "https://creativecommons.org/licenses/by-nc/4.0/"),
}


@dataclass(frozen=True)
class File:
    path: str
    size: int
    sha256: str


@dataclass(frozen=True)
class Model:
    id: str
    title: str
    family: str
    runner: str
    repo: str
    revision: str
    files: tuple[File, ...]
    licence: str
    summary: str
    input_size: int = 518
    metric: bool = False
    note: str = ""
    extra: dict = field(default_factory=dict)

    @property
    def group(self) -> str:
        return FREE if self.licence in ("apache-2.0", "mit") else CHOICE

    @property
    def size(self) -> int:
        return sum(f.size for f in self.files)

    def card(self) -> str:
        return "https://huggingface.co/%s/blob/%s/README.md" % (self.repo, self.revision)

    def url(self, file: File) -> str:
        return "https://huggingface.co/%s/resolve/%s/%s" % (self.repo, self.revision, file.path)

    def entry(self) -> dict:
        name, link = LICENCES[self.licence]
        return {
            "id": self.id,
            "title": self.title,
            "family": self.family,
            "runner": self.runner,
            "repo": self.repo,
            "revision": self.revision,
            "group": self.group,
            "licence": name,
            "licenceUrl": link,
            "card": self.card(),
            "size": self.size,
            "files": [{"path": f.path, "size": f.size, "sha256": f.sha256} for f in self.files],
            "summary": self.summary,
            "inputSize": self.input_size,
            "metric": self.metric,
            "note": self.note,
        }


def _da3(id: str, title: str, repo: str, revision: str, weights: File, config: File, licence: str, summary: str, **more) -> Model:
    return Model(id, title, "Depth Anything 3", "da3", "depth-anything/" + repo, revision, (config, weights), licence, summary, input_size=504, **more)


MODELS: tuple[Model, ...] = (
    Model(
        "dav2-small",
        "Depth Anything V2 Small",
        "Depth Anything V2",
        "onnx",
        "onnx-community/depth-anything-v2-small",
        "4472b7362082ad9968fee890ca0f1e5aca36b93d",
        (File("onnx/model.onnx", 99060839, "afb6a5c28f3b6bf1618c6e43f02073ef9dfdc70e937502d51603e57b0a1df10c"),),
        "apache-2.0",
        "Relative depth from one picture, fast on any computer. Runs on ONNX Runtime, so it needs no torch.",
    ),
    Model(
        "dav2-base",
        "Depth Anything V2 Base",
        "Depth Anything V2",
        "v2",
        "depth-anything/Depth-Anything-V2-Base",
        "a4e71a6c2ce52fe50df0f212066b0d4a87be9b5e",
        (File("depth_anything_v2_vitb.pth", 389961218, "0d2b7002e62d39d655571c371333340bd88f67ab95050c03591555aa05645328"),),
        "cc-by-nc-4.0",
        "Relative depth with finer edges than Small. Needs the torch runtime.",
        extra={"encoder": "vitb"},
    ),
    Model(
        "dav2-large",
        "Depth Anything V2 Large",
        "Depth Anything V2",
        "v2",
        "depth-anything/Depth-Anything-V2-Large",
        "cbbb86a30ce19b5684b7a05155dc7e6cbc7685b9",
        (File("depth_anything_v2_vitl.pth", 1341395338, "a7ea19fa0ed99244e67b624c72b8580b7e9553043245905be58796a608eb9345"),),
        "cc-by-nc-4.0",
        "The most detailed V2 model. Needs the torch runtime and is slow without a graphics card.",
        extra={"encoder": "vitl"},
    ),
    _da3(
        "da3-small",
        "Depth Anything 3 Small",
        "DA3-SMALL",
        "e08cab65ca0ec38e7826075418411ab90cab4da3",
        File("model.safetensors", 137248940, "364492e38a3a06d221ac75da7f6621ada3f2361cd24fde11ba79091e9f40efcf"),
        File("config.json", 1202, "a486e29e82b7ab4a7d4cefc1ea4526cfe2ae438a572c8ca98917cfbcde7447d2"),
        "apache-2.0",
        "Depth Anything 3's smallest any-view model: depth and a camera from one picture or several.",
    ),
    _da3(
        "da3-base",
        "Depth Anything 3 Base",
        "DA3-BASE",
        "f4a6c9b3c95e41c82048423d3493a81ec3fa810e",
        File("model.safetensors", 541518028, "e01067dc1659613083d9145a9a2547ccdbe6ccbbf83c4fe7b3e8a4e2bdae78b5"),
        File("config.json", 1205, "5e34115ebc17bd2d8d43033c5f72e9446ac8833fd61d3fa160b7e67e0bb5b7b5"),
        "apache-2.0",
        "The any-view model one size up, with cleaner surfaces than Small.",
    ),
    _da3(
        "da3-large",
        "Depth Anything 3 Large 1.1",
        "DA3-LARGE-1.1",
        "0e109ae307c5982f319a67cf6f9f99ccdc0ec97c",
        File("model.safetensors", 1643843860, "739905c423cf0d6ccaf9e61a8401d82ba1ac32d7f4d3ee6dca8f92b377633f64"),
        File("config.json", 1213, "744dcaf53859490ed92fc6cb98d68d3daf624b8c54533aaf604bdb53f06321f5"),
        "apache-2.0",
        "The large any-view model, release 1.1.",
        note="This revision's model card and Hugging Face metadata declare Apache-2.0; the publisher's GitHub table lists CC BY-NC 4.0. FormDepth follows the repository's own declaration at the pinned revision.",
    ),
    _da3(
        "da3-mono-large",
        "Depth Anything 3 Mono Large",
        "DA3MONO-LARGE",
        "f465978e618db8cc79c83b8bbf24964857db1875",
        File("model.safetensors", 1336734448, "7a799a7f95eb8d4c404c2ca8be3dc3276b350a417ddc4420db72ba850cc0e960"),
        File("config.json", 845, "649809acdfe99631293430bfb8bcd85620a1bba47bb4e27689bd204c645a4204"),
        "apache-2.0",
        "Tuned for one picture at a time: the sharpest relative depth of the free models.",
    ),
    _da3(
        "da3-metric-large",
        "Depth Anything 3 Metric Large",
        "DA3METRIC-LARGE",
        "4010e39f3634a45bc60553321fb49fb760bd594e",
        File("model.safetensors", 1336734448, "bbea5b0b3ee389849cffa7ddae89de064a90abd2b055fc5aa99aac68db324776"),
        File("config.json", 847, "a336f3e76fe375aaae17a9aed9130c9f2aa061535d317ec57dcb2f1f02e1dd53"),
        "apache-2.0",
        "Depth in metres. Uses the picture's focal length, estimated when the picture does not say.",
        metric=True,
    ),
    _da3(
        "da3-giant",
        "Depth Anything 3 Giant 1.1",
        "DA3-GIANT-1.1",
        "72ee9f89ce4e50d704e9d55ee9c646ec8dc25a19",
        File("model.safetensors", 5422814644, "1e47a08338ca73a6d6a21d37fd060b26b993b672bc6ddf6295fe474df2592001"),
        File("config.json", 1880, "74626a50d6dee2a11820291a4305c1a34aa5adc4f7260908bbdbc9a939ba8e93"),
        "cc-by-nc-4.0",
        "The largest any-view model. Needs a graphics card with plenty of memory.",
    ),
    _da3(
        "da3-nested",
        "Depth Anything 3 Nested Giant Large 1.1",
        "DA3NESTED-GIANT-LARGE-1.1",
        "b2359bdf726fb44ef62acca04d629dcf158053e7",
        File("model.safetensors", 6759558100, "8ebe871a022ed58d2fc8fdfb2ebdb31d57b60fe39611c849095851a7b7c6020c"),
        File("config.json", 3113, "09adf89474017e717bc05aa86fd3a378708ba8914b036d61874eced328069468"),
        "cc-by-nc-4.0",
        "Giant and Metric Large together: any-view depth already in metres.",
        metric=True,
    ),
)

BY_ID = {m.id: m for m in MODELS}


def find(model_id: str) -> Model | None:
    return BY_ID.get(str(model_id).strip())


def listing() -> list[dict]:
    return [m.entry() for m in MODELS]
